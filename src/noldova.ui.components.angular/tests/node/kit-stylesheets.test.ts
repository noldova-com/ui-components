/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { describe, it } from "node:test";

const styles = path.join(import.meta.dirname, "../../src/styles");
const symbolClass = ".material-symbols-rounded";
const family = "\"Material Symbols Rounded\"";
const importPattern = /^@import "([^"]+)";$/gmu;
const commentPattern = /\/\*[\s\S]*?\*\//gu;
const anySiblingPattern = /[^{};,]*[+~]\s*\*\s*(?=[,{])/gu;

// A rule's prelude, such as a selector list or @font-face, and its declarations, at the top of a stylesheet.
class CssRule {
  public readonly prelude: string;
  public readonly declarations: ReadonlyMap<string, string>;

  public constructor(prelude: string, body: string) {
    this.prelude = prelude;
    this.declarations = new Map(body.split(";").map(t => t.trim()).filter(t => t !== "").map(t => {
      const colon = t.indexOf(":");
      return [t.slice(0, colon).trim(), t.slice(colon + 1).trim()];
    }));
  }

  public static parse(text: string): readonly CssRule[] {
    const rules: CssRule[] = [];
    let start = 0;
    for (let index = text.indexOf("{"); index !== -1; index = text.indexOf("{", start)) {
      let depth = 1;
      let end = index + 1;
      for (; depth > 0 && end < text.length; end++)
        depth += text[end] === "{" ? 1 : text[end] === "}" ? -1 : 0;
      rules.push(new CssRule(text.slice(start, index).split(";").at(-1)?.trim() ?? "", text.slice(index + 1, end - 1)));
      start = end;
    }
    return rules;
  }
}

// A stylesheet a stylesheet imports: one of the kit's own beside it, or a package's, from the nearest node_modules that holds it.
function resolveImport(from: string, target: string): string {
  if (target.startsWith("./"))
    return path.join(path.dirname(from), target);
  for (let folder = path.dirname(from); ; folder = path.dirname(folder)) {
    const file = path.join(folder, "node_modules", target);
    if (existsSync(file))
      return file;
    assert.notEqual(path.dirname(folder), folder, `${target} isn't installed.`);
  }
}

// Every top-level rule a stylesheet holds, after those of each stylesheet it imports, in the order a browser applies them.
async function rulesOfAsync(file: string): Promise<readonly CssRule[]> {
  const text = (await readFile(file, "utf8")).replaceAll(commentPattern, "");
  const imported: CssRule[] = [];
  for (const target of [...text.matchAll(importPattern)].flatMap(t => t[1] ?? []))
    imported.push(...await rulesOfAsync(resolveImport(file, target)));
  return [...imported, ...CssRule.parse(text)];
}

// The declarations the symbol class gets from a stylesheet's rules for that class alone, each from the last rule that sets it.
function symbolDeclarations(rules: readonly CssRule[]): ReadonlyMap<string, string> {
  return new Map(rules.filter(t => t.prelude === symbolClass).flatMap(t => [...t.declarations]));
}

function symbolFaces(rules: readonly CssRule[]): readonly CssRule[] {
  return rules.filter(t => t.prelude === "@font-face" && t.declarations.get("font-family") === family);
}

describe("The kit's stylesheets", () => {
  it("give the symbol class material-symbols' own declarations in symbols.css, in the same order, so it changes nothing after the package's rule", async () => {
    const own = symbolDeclarations(await rulesOfAsync(resolveImport(path.join(styles, "kit.css"), "material-symbols/rounded.css")));
    assert.ok(own.size > 0);

    assert.deepEqual([...symbolDeclarations(await rulesOfAsync(path.join(styles, "symbols.css")))], [...own]);
  });

  it("give the symbol class the same declarations from kit.css and from kit-without-symbol-font.css", async () => {
    assert.deepEqual([...symbolDeclarations(await rulesOfAsync(path.join(styles, "kit-without-symbol-font.css")))],
      [...symbolDeclarations(await rulesOfAsync(path.join(styles, "kit.css")))]);
  });

  it("load the whole symbol font from kit.css only, so a site's own subset is the only font kit-without-symbol-font.css leaves", async () => {
    assert.equal(symbolFaces(await rulesOfAsync(path.join(styles, "kit.css"))).length, 1);
    assert.deepEqual(symbolFaces(await rulesOfAsync(path.join(styles, "kit-without-symbol-font.css"))), []);
  });

  it("have no selector that ends in any sibling, with which each row added to a page can restyle every row on it", async () => {
    const source = path.join(styles, "..");
    const files = (await readdir(source, { recursive: true })).filter(t => t.endsWith(".css"));
    const texts = await Promise.all(files.map(t => readFile(path.join(source, t), "utf8")));
    assert.ok(files.some(t => t.endsWith("markdown-view.component.css")));

    assert.deepEqual(texts.flatMap(t => t.replaceAll(commentPattern, "").match(anySiblingPattern) ?? []).map(t => t.trim()), []);
  });
});
