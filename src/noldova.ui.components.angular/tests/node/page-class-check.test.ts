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

import { PageClassCheck } from "../../scripts/checks/page-class-check.ts";

const kit = "src/noldova.ui.components.angular/src/app";

// What the check answered over a set of source files: whether it passed, and the line each finding names.
class PageClassCheckResult {
  private static readonly FINDING: string = " tests ";

  public readonly isPassed: boolean;
  public readonly places: readonly string[];

  public constructor(isPassed: boolean, output: string) {
    this.isPassed = isPassed;
    this.places = output.split("\n").filter(t => t.includes(PageClassCheckResult.FINDING)).map(t => t.slice(0, t.indexOf(PageClassCheckResult.FINDING)));
  }

  public static async runAsync(files: Readonly<Record<string, string>>): Promise<PageClassCheckResult> {
    const root = await mkdtemp(path.join(tmpdir(), "page-class-check-"));
    try {
      await mkdir(path.join(root, kit), { recursive: true });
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
      const isPassed = await new PageClassCheck(root).runAsync(sink);
      return new PageClassCheckResult(isPassed, output);
    }
    finally {
      await rm(root, { recursive: true, force: true });
    }
  }
}

describe("PageClassCheck", () => {
  it("passes the helper, the kit's own classes, an app's event and an error", async () => {
    const result = await PageClassCheckResult.runAsync({
      [`${kit}/models/kind.ts`]: "export const a = (t: unknown) => DomType.is(t, Element) || t instanceof MessageText || t instanceof ContentMovedEvent || t instanceof DOMException;\n",
      [`${kit}/models/type.ts`]: "export const b = (t: unknown, type: typeof Element) => t instanceof type;\n"
    });

    assert.equal(result.isPassed, true);
    assert.deepEqual(result.places, []);
  });

  it("fails on a bare instanceof with a node, an element or an event, naming the file and line", async () => {
    const result = await PageClassCheckResult.runAsync({
      [`${kit}/parts/animation.ts`]: "export const a = (t: Animation) => t instanceof CSSTransition;\n",
      [`${kit}/parts/element.ts`]: "export const b = (t: EventTarget) => t instanceof HTMLInputElement;\n",
      [`${kit}/parts/event.ts`]: "\nexport const c = (t: Event) => !(t instanceof KeyboardEvent);\n",
      [`${kit}/parts/node.ts`]: "export const d = (t: unknown) => t instanceof globalThis.Node;\n",
      [`${kit}/parts/text.ts`]: "export const e = (t: Node) => t instanceof Text || t instanceof Event;\n"
    });

    assert.equal(result.isPassed, false);
    assert.deepEqual(result.places, [`${kit}/parts/animation.ts:1`, `${kit}/parts/element.ts:1`, `${kit}/parts/event.ts:2`, `${kit}/parts/node.ts:1`, `${kit}/parts/text.ts:1`]);
  });
});
