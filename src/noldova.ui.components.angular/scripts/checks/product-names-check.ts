/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Writable } from "node:stream";

import type { ICheck } from "./interfaces/i-check.ts";
import type { ProcessRunner } from "../processes/process-runner.ts";

export class ProductNamesCheck implements ICheck {
  private static readonly GIT: string = "git";
  private static readonly LIST_ARGUMENTS: readonly string[] = ["ls-files", "-z"];
  private static readonly LIST_TIMEOUT: number = 60_000;
  private static readonly RELEASE_NOTES: string = "CHANGELOG.md";
  private static readonly PRODUCT_NAME: RegExp = /team[\s_-]?run|commit[\s_-]?line/giu;
  private static readonly ENCODING: BufferEncoding = "utf8";
  private static readonly BINARY_BYTE: number = 0;

  private readonly root: string;
  private readonly runner: ProcessRunner;

  public readonly title: string = "Product names";

  public constructor(root: string, runner: ProcessRunner) {
    this.root = root;
    this.runner = runner;
  }

  public async runAsync(output: Writable): Promise<boolean> {
    const listed = await this.runner.captureAsync(ProductNamesCheck.GIT, ProductNamesCheck.LIST_ARGUMENTS, this.root, ProductNamesCheck.LIST_TIMEOUT);
    if (!listed.isSuccessful) {
      output.write(`git ls-files failed: ${listed.text}\n`);
      return false;
    }
    const files = listed.output.split("\0").filter(t => t.length > 0 && t !== ProductNamesCheck.RELEASE_NOTES).sort();
    const findings: string[] = [];
    let count = 0;
    for (const file of files) {
      const content = await readFile(path.join(this.root, file));
      if (content.includes(ProductNamesCheck.BINARY_BYTE))
        continue;
      count++;
      content.toString(ProductNamesCheck.ENCODING).split("\n").forEach((line, index) => {
        for (const name of line.matchAll(ProductNamesCheck.PRODUCT_NAME))
          findings.push(`${file}:${index + 1} names the product ${name[0]}; the kit is shared, so name an example such as Example or example.com instead.`);
      });
    }
    for (const finding of findings)
      output.write(`${finding}\n`);
    output.write(`Read ${count} tracked text files, all but ${ProductNamesCheck.RELEASE_NOTES}, for a Noldova product's name.\n`);
    return findings.length === 0;
  }
}
