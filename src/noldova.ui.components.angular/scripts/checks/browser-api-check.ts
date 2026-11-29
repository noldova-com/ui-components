/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { Writable } from "node:stream";

import type { ICheck } from "./interfaces/i-check.ts";

export class BrowserApiCheck implements ICheck {
  private static readonly FOLDERS: readonly string[] = ["src/noldova.ui.components.angular/src", "src/noldova.ui.components.angular.docs/src"];
  private static readonly SOURCE: RegExp = /\.ts$/;
  private static readonly DECLARATIONS: RegExp = /\.d\.ts$/;
  private static readonly CALLS: readonly (readonly [RegExp, string])[] = [
    [/\.checkVisibility\s*\(/, "Element.checkVisibility(), which Safari before 17.4 lacks; call ElementVisibility.isDrawn instead"]
  ];
  private static readonly ENCODING: BufferEncoding = "utf8";

  private readonly root: string;

  public readonly title: string = "browser APIs";

  public constructor(root: string) {
    this.root = root;
  }

  public async runAsync(output: Writable): Promise<boolean> {
    const findings: string[] = [];
    let count = 0;
    for (const folder of BrowserApiCheck.FOLDERS) {
      const files = (await readdir(path.join(this.root, folder), { recursive: true }))
        .filter(t => BrowserApiCheck.SOURCE.test(t) && !BrowserApiCheck.DECLARATIONS.test(t)).sort();
      count += files.length;
      for (const file of files) {
        const lines = (await readFile(path.join(this.root, folder, file), BrowserApiCheck.ENCODING)).split("\n");
        lines.forEach((line, index) => {
          for (const [call, advice] of BrowserApiCheck.CALLS)
            if (call.test(line))
              findings.push(`${path.posix.join(folder, file.split(path.sep).join(path.posix.sep))}:${index + 1} calls ${advice}.`);
        });
      }
    }
    for (const finding of findings)
      output.write(`${finding}\n`);
    output.write(`Read ${count} files under ${BrowserApiCheck.FOLDERS.join(" and ")} for a browser API a supported browser lacks.\n`);
    return findings.length === 0;
  }
}
