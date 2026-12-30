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

export class PageClassCheck implements ICheck {
  private static readonly FOLDERS: readonly string[] = ["src/noldova.ui.components.angular/src/app"];
  private static readonly SOURCE: RegExp = /\.ts$/;
  private static readonly DECLARATIONS: RegExp = /\.d\.ts$/;
  private static readonly TEST: RegExp = new RegExp(String.raw`\binstanceof\s+(?:(?:globalThis|window)\.)?(?:Node|Element|Text|Comment|Attr|Document|DocumentFragment|ShadowRoot|Window|Range|Selection`
    + String.raw`|Animation|AnimationEffect|KeyframeEffect|EventTarget|(?:HTML|SVG|CSS|DOMRect)\w*`
    + String.raw`|(?:UI|Keyboard|Mouse|Pointer|Focus|Input|Drag|Wheel|Touch|Clipboard|Composition|Submit|Toggle|Animation|Transition)?Event)\b`);
  private static readonly ENCODING: BufferEncoding = "utf8";

  private readonly root: string;

  public readonly title: string = "page classes";

  public constructor(root: string) {
    this.root = root;
  }

  public async runAsync(output: Writable): Promise<boolean> {
    const findings: string[] = [];
    let count = 0;
    for (const folder of PageClassCheck.FOLDERS) {
      const files = (await readdir(path.join(this.root, folder), { recursive: true }))
        .filter(t => PageClassCheck.SOURCE.test(t) && !PageClassCheck.DECLARATIONS.test(t)).sort();
      count += files.length;
      for (const file of files) {
        const lines = (await readFile(path.join(this.root, folder, file), PageClassCheck.ENCODING)).split("\n");
        lines.forEach((line, index) => {
          if (PageClassCheck.TEST.test(line))
            findings.push(`${path.posix.join(folder, file.split(path.sep).join(path.posix.sep))}:${index + 1} tests a class of the page's window, which misses what the app's layer made; call DomType.is instead.`);
        });
      }
    }
    for (const finding of findings)
      output.write(`${finding}\n`);
    output.write(`Read ${count} files under ${PageClassCheck.FOLDERS.join(" and ")} for an instanceof with a class of the page's window.\n`);
    return findings.length === 0;
  }
}
