/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Writable } from "node:stream";
import { describe, it } from "node:test";

import { IconFontCheck } from "../../scripts/checks/icon-font-check.ts";

class IconFontCheckResult {
  public static readonly SITE_FONT: string = `${IconFontCheck.SITE_FONTS}/material-symbols-12345678.woff2`;
  public static readonly FILES: readonly string[] = [...IconFontCheck.FILES, IconFontCheckResult.SITE_FONT];

  public readonly isPassed: boolean;
  public readonly output: string;

  public constructor(isPassed: boolean, output: string) {
    this.isPassed = isPassed;
    this.output = output;
  }

  // Every file holds its own name, and the record is made of those; then one file's text changes, or the file is left out.
  public static async runAsync(changed: string | null, text: string | null, unrecorded: string | null = null): Promise<IconFontCheckResult> {
    const root = await mkdtemp(path.join(tmpdir(), "icon-font-check-"));
    try {
      const record = Object.fromEntries(IconFontCheckResult.FILES.filter(t => t !== unrecorded).map(t => [t, createHash("sha256").update(t).digest("hex")]));
      const files = new Map<string, string | null>([...IconFontCheckResult.FILES.map((t): [string, string] => [t, t]), [IconFontCheck.RECORD, JSON.stringify(record)]]);
      if (changed !== null)
        files.set(changed, text);
      for (const [name, content] of files) {
        await mkdir(path.dirname(path.join(root, name)), { recursive: true });
        if (content === null)
          continue;
        await writeFile(path.join(root, name), content);
      }
      let output = "";
      const sink = new Writable({
        write: (chunk: Buffer, _encoding, done) => {
          output += chunk.toString();
          done();
        }
      });
      return new IconFontCheckResult(await new IconFontCheck(root).runAsync(sink), output);
    }
    finally {
      await rm(root, { recursive: true, force: true });
    }
  }
}

describe("The icon font check", () => {
  it("passes while the font and what it was made from are as recorded", async () => {
    assert.equal((await IconFontCheckResult.runAsync(null, null)).isPassed, true);
  });

  it("fails and names the documentation site's font once it is one the script didn't cut", async () => {
    const file = `${IconFontCheck.SITE_FONTS}/material-symbols-87654321.woff2`;
    const result = await IconFontCheckResult.runAsync(file, "new");

    assert.deepEqual([result.isPassed, result.output.startsWith(`${file} differ from ${IconFontCheck.RECORD};`)], [false, true]);
  });

  it("fails and names the documentation site's font once its folder no longer holds it", async () => {
    const result = await IconFontCheckResult.runAsync(IconFontCheckResult.SITE_FONT, null);

    assert.deepEqual([result.isPassed, result.output.startsWith(`${IconFontCheckResult.SITE_FONT} differ from ${IconFontCheck.RECORD};`)], [false, true]);
  });

  for (const file of IconFontCheck.FILES) {
    it(`fails and names ${path.basename(file)} once it has changed, is gone or has no record`, async () => {
      for (const result of [await IconFontCheckResult.runAsync(file, "new"), await IconFontCheckResult.runAsync(file, null), await IconFontCheckResult.runAsync(null, null, file)])
        assert.deepEqual([result.isPassed, result.output.startsWith(`${file} differ from ${IconFontCheck.RECORD};`)], [false, true]);
    });
  }
});
