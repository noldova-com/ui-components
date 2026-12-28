/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import type { Writable } from "node:stream";

import type { ICheck } from "./interfaces/i-check.ts";
import { JsonFields } from "../angular/json-fields.ts";

export class IconFontCheck implements ICheck {
  public static readonly FOLDER: string = "src/noldova.ui.components.angular/scripts/icon-font";
  public static readonly RECORD: string = `${IconFontCheck.FOLDER}/record.json`;
  public static readonly FILES: readonly string[] = [
    "node_modules/material-symbols/material-symbols-rounded.woff2",
    `${IconFontCheck.FOLDER}/build.py`,
    `${IconFontCheck.FOLDER}/sizes.json`,
    "assets/fonts/material-symbols-rounded.woff2"
  ];
  // The documentation site's font is named by its SHA-256, so the record and the folder say which file it is, and must say the same.
  public static readonly SITE_FONTS: string = "src/noldova.ui.components.angular.docs/public/assets/fonts";
  private static readonly ENCODING: BufferEncoding = "utf8";

  private readonly root: string;

  public readonly title: string = "Icon font";

  public constructor(root: string) {
    this.root = root;
  }

  public async runAsync(output: Writable): Promise<boolean> {
    const record = JsonFields.parse(await readFile(path.join(this.root, IconFontCheck.RECORD), IconFontCheck.ENCODING), IconFontCheck.RECORD);
    const changed: string[] = [];
    const site = (await readdir(path.join(this.root, IconFontCheck.SITE_FONTS))).sort().map(t => `${IconFontCheck.SITE_FONTS}/${t}`);
    for (const file of new Set([...IconFontCheck.FILES, ...record.names(), ...site]))
      if (!record.has(file) || !existsSync(path.join(this.root, file)) || record.text(file) !== await this.digestAsync(file))
        changed.push(file);
    output.write(changed.length === 0
      ? "The kit's icon font was made from the installed icon package and its table of sizes, and the documentation site's from the kit's.\n"
      : `${changed.join(", ")} differ from ${IconFontCheck.RECORD}; make the font again as ${IconFontCheck.FOLDER}/README.md says, and commit it with its record.\n`);
    return changed.length === 0;
  }

  private async digestAsync(file: string): Promise<string> {
    return createHash("sha256").update(await readFile(path.join(this.root, file))).digest("hex");
  }
}
