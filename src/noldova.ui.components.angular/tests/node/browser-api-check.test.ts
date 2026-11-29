/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Writable } from "node:stream";
import { describe, it } from "node:test";

import { BrowserApiCheck } from "../../scripts/checks/browser-api-check.ts";

const kit = "src/noldova.ui.components.angular/src";
const docs = "src/noldova.ui.components.angular.docs/src";

// What the check answered over a set of source files: whether it passed, and the line each finding names.
class BrowserApiCheckResult {
  private static readonly FINDING: string = " names ";

  public readonly isPassed: boolean;
  public readonly places: readonly string[];

  public constructor(isPassed: boolean, output: string) {
    this.isPassed = isPassed;
    this.places = output.split("\n").filter(t => t.includes(BrowserApiCheckResult.FINDING)).map(t => t.slice(0, t.indexOf(BrowserApiCheckResult.FINDING)));
  }

  public static async runAsync(files: Readonly<Record<string, string>>): Promise<BrowserApiCheckResult> {
    const root = await mkdtemp(path.join(tmpdir(), "browser-api-check-"));
    try {
      await mkdir(path.join(root, kit), { recursive: true });
      await mkdir(path.join(root, docs), { recursive: true });
      for (const [name, text] of Object.entries(files)) {
        await mkdir(path.dirname(path.join(root, name)), { recursive: true });
        await writeFile(path.join(root, name), text);
      }
      let output = "";
      const sink = new Writable({
        write: (chunk: Buffer, _encoding, done) => {
          output += chunk.toString();
          done();
        }
      });
      const isPassed = await new BrowserApiCheck(root).runAsync(sink);
      return new BrowserApiCheckResult(isPassed, output);
    }
    finally {
      await rm(root, { recursive: true, force: true });
    }
  }
}

describe("BrowserApiCheck", () => {
  it("passes source that names no checkVisibility, nor one only inside a longer name", async () => {
    const result = await BrowserApiCheckResult.runAsync({
      [`${kit}/app/models/drawn.ts`]: "export const isDrawn = (t: Element): boolean => t.getClientRects().length > 0;\nexport const checkVisibilityLater = 1;\n"
    });

    assert.equal(result.isPassed, true);
    assert.deepEqual(result.places, []);
  });

  it("fails on each form of checkVisibility in the kit's and the docs site's source, naming the file and line", async () => {
    const result = await BrowserApiCheckResult.runAsync({
      [`${kit}/app/parts/call.ts`]: "export const a = (t: Element) => t.checkVisibility();\n",
      [`${kit}/app/parts/optional.ts`]: "\nexport const b = (t: Element) => t.checkVisibility?.();\n",
      [`${kit}/app/parts/indexed.ts`]: "export const c = (t: Element) => t[\"checkVisibility\"]();\n",
      [`${kit}/app/parts/borrowed.ts`]: "export const d = (t: Element) => Element.prototype.checkVisibility.call(t);\n",
      [`${docs}/app/page.ts`]: "export const e = (t: Element) => t.checkVisibility({ visibilityProperty: true });\n"
    });

    assert.equal(result.isPassed, false);
    assert.deepEqual(result.places, [
      `${kit}/app/parts/borrowed.ts:1`,
      `${kit}/app/parts/call.ts:1`,
      `${kit}/app/parts/indexed.ts:1`,
      `${kit}/app/parts/optional.ts:2`,
      `${docs}/app/page.ts:1`
    ]);
  });
});
