/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, it } from "node:test";

const styles = path.join(import.meta.dirname, "../../src/styles");
const importPattern = /^@import "([^"]+)";$/gmu;

// The stylesheets a stylesheet of the kit imports, in order, with those of the kit's own it imports in turn.
async function importsOfAsync(name: string): Promise<readonly string[]> {
  const text = await readFile(path.join(styles, name), "utf8");
  const imports: string[] = [];
  for (const target of [...text.matchAll(importPattern)].flatMap(t => t[1] ?? [])) {
    imports.push(target);
    if (target.startsWith("./"))
      imports.push(...await importsOfAsync(target.slice(2)));
  }
  return imports;
}

describe("The kit's stylesheets", () => {
  it("load everything kit.css loads but the whole symbol font from kit-without-symbol-font.css, the symbol class's rules first", async () => {
    const whole = await importsOfAsync("kit.css");
    const without = await importsOfAsync("kit-without-symbol-font.css");

    assert.deepEqual(whole, ["material-symbols/rounded.css", "./kit-without-symbol-font.css", ...without]);
    assert.equal(without[0], "./symbols.css");
    assert.ok(!without.some(t => t.startsWith("material-symbols")), without.join(", "));
  });

  it("declare no font for the symbol class in kit-without-symbol-font.css, so a site's own subset is the only one", async () => {
    const own = (await importsOfAsync("kit-without-symbol-font.css")).filter(t => t.startsWith("./"));
    for (const name of ["kit-without-symbol-font.css", ...own.map(t => t.slice(2))])
      assert.doesNotMatch(await readFile(path.join(styles, name), "utf8"), /@font-face\s*\{[^}]*Material Symbols/u, name);
  });
});
