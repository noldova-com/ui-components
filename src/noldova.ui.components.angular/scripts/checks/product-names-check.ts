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

import "@noldova/context.core";

import type { ICheck } from "./interfaces/i-check.ts";
import type { ProcessRunner } from "../processes/process-runner.ts";

export class ProductNamesCheck implements ICheck {
  private static readonly GIT: string = "git";
  private static readonly LIST_ARGUMENTS: readonly string[] = ["ls-files", "-z"];
  private static readonly LIST_TIMEOUT: number = 60_000;
  private static readonly RELEASE_NOTES: string = "CHANGELOG.md";
  private static readonly SECTION: string = "## ";
  private static readonly VERSION_HEADING: RegExp = /^## (\d+)\.(\d+)\.(\d+)$/u;
  private static readonly LAST_RELEASED: readonly number[] = [0, 0, 47];
  private static readonly VERSION_PART_LIMIT: number = 100_000;
  private static readonly PRODUCT_NAME: RegExp = /team[\s_-]*run|commit[\s_-]*line/giu;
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
    const files = listed.output.split("\0").filter(t => t.length > 0).sort();
    const findings: string[] = [];
    let count = 0;
    for (const file of files) {
      const content = await readFile(path.join(this.root, file));
      if (content.includes(ProductNamesCheck.BINARY_BYTE))
        continue;
      count++;
      let isReleased = false;
      content.toString(ProductNamesCheck.ENCODING).split("\n").forEach((line, index) => {
        if (file === ProductNamesCheck.RELEASE_NOTES && line.startsWith(ProductNamesCheck.SECTION))
          isReleased = ProductNamesCheck.isReleasedHeading(line);
        if (isReleased)
          return;
        for (const name of line.matchAll(ProductNamesCheck.PRODUCT_NAME))
          findings.push(`${file}:${index + 1} names the product ${name[0]}; the kit is shared, so name an example such as Example or example.com instead.`);
      });
    }
    for (const finding of findings)
      output.write(`${finding}\n`);
    output.write(`Read ${count} tracked text files, ${ProductNamesCheck.RELEASE_NOTES} but its sections of version ${ProductNamesCheck.LAST_RELEASED.join(".")} and before, for a Noldova product's name.\n`);
    return findings.length === 0;
  }

  private static isReleasedHeading(line: string): boolean {
    const heading = ProductNamesCheck.VERSION_HEADING.exec(line.trimEnd());
    if (Object.isNull(heading))
      return false;
    return ProductNamesCheck.orderOf(heading.slice(1).map(Number)) <= ProductNamesCheck.orderOf(ProductNamesCheck.LAST_RELEASED);
  }

  private static orderOf(version: readonly number[]): number {
    return version.reduce((order, part) => order * ProductNamesCheck.VERSION_PART_LIMIT + part, 0);
  }
}
