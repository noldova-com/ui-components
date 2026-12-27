/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import * as engine from "@shikijs/engine-javascript";
import * as shiki from "@shikijs/primitive";

import { CodeTokenKind } from "../../../src/app/enums/code-token-kind";
import { CodeToken } from "../../../src/app/models/code-token";
import { CodeTokenizer } from "../../../src/app/models/code-tokenizer";
import { Resources } from "../../../src/resources";

describe("CodeTokenizer", () => {
  const code = "{\n  \"a\": [1, 2.5e3, true, null],\n  \"b\": { \"c\": \"d\\n\" }\n}\n";

  const startAsync = async (compiled: string[]): Promise<CodeTokenizer> => {
    const counted: typeof engine = {
      ...engine,
      createJavaScriptRegexEngine: options => engine.createJavaScriptRegexEngine({
        ...options,
        regexConstructor: pattern => {
          compiled.push(pattern);
          return engine.defaultJavaScriptRegexConstructor(pattern);
        }
      })
    };
    const tokenizer = new CodeTokenizer(shiki, CodeTokenizer.primitiveOf(shiki, counted));
    await tokenizer.loadAsync((await import("@shikijs/langs/json")).default);
    tokenizer.warm("json");
    return tokenizer;
  };

  let first: CodeTokenizer;
  let firstTokens: readonly CodeToken[];

  beforeAll(async () => {
    first = await startAsync([]);
    firstTokens = first.tokenize(code, "json", Resources.codeNoTokenizeTimeLimit);
  });

  afterAll(() => first.dispose());

  it("compiles none of the patterns an earlier tokenizer on the page compiled, and colors the same", async () => {
    const compiled: string[] = [];
    const later = await startAsync(compiled);

    expect([compiled, later.tokenize(code, "json", Resources.codeNoTokenizeTimeLimit)]).toEqual([[], firstTokens]);
    later.dispose();
  });

  it("compiles again a pattern whose compile failed for an earlier tokenizer on the page, so one failure leaves its grammar's code plain only there", async () => {
    const grammar = { name: "failed-once", scopeName: "source.failed-once", patterns: [{ match: "\\bfailedOnce\\b", name: "keyword.control" }], repository: {} };
    const failing: typeof engine = {
      ...engine,
      createJavaScriptRegexEngine: options => engine.createJavaScriptRegexEngine({
        ...options,
        regexConstructor: () => {
          throw new RangeError("Maximum call stack size exceeded");
        }
      })
    };
    const tokensOf = async (regexEngine: typeof engine): Promise<readonly CodeToken[]> => {
      const tokenizer = new CodeTokenizer(shiki, CodeTokenizer.primitiveOf(shiki, regexEngine));
      await tokenizer.loadAsync(grammar);
      const tokens = tokenizer.tokenize("failedOnce", grammar.name, Resources.codeNoTokenizeTimeLimit);
      tokenizer.dispose();
      return tokens;
    };

    expect([await tokensOf(failing), await tokensOf(engine)]).toEqual([[], [new CodeToken(0, "failedOnce", CodeTokenKind.Control)]]);
  });

  it("colors inline code in Markdown source as a string, its backticks and the code in a heading or bold text included, and leaves indented code plain", async () => {
    const tokenizer = new CodeTokenizer(shiki, CodeTokenizer.primitiveOf(shiki, engine));
    await tokenizer.loadAsync((await import("@shikijs/langs/markdown")).default);
    const source = "Ask `@<name>` or ``a`b``.\n\n## Use `x`\n\n**Not `y`**\n\n    plain\n";
    const strings = tokenizer.tokenize(source, "markdown", Resources.codeNoTokenizeTimeLimit).filter(t => t.kind === CodeTokenKind.String);
    tokenizer.dispose();
    const colored = new Set(strings.flatMap(t => [...t.text].map((_, index) => t.start + index)));

    expect([...source].map((t, index) => colored.has(index) ? t : " ").join("").trim().split(/ {2,}/u)).toEqual(["`@<name>`", "``a`b``", "`x`", "`y`"]);
  });

  for (const [name, source, expected] of [
    ["the marks of bold, italic and struck text as keywords, their text plain", "a **b** __c__ *d* _e_ ~~f~~",
      [["**", CodeTokenKind.Keyword], ["**", CodeTokenKind.Keyword], ["__", CodeTokenKind.Keyword], ["__", CodeTokenKind.Keyword], ["*", CodeTokenKind.Keyword],
        ["*", CodeTokenKind.Keyword], ["_", CodeTokenKind.Keyword], ["_", CodeTokenKind.Keyword], ["~~", CodeTokenKind.Keyword], ["~~", CodeTokenKind.Keyword]]],
    ["a heading with its number signs, before and after it, as one kind", "## a ##\n\nb", [["## a ##", CodeTokenKind.Meta]]],
    ["a list's bullets and numbers as control words, a nested item's included", "- a\n  * b\n+ c\n\nd\n\n1. e\n2. f",
      [["-", CodeTokenKind.Control], ["*", CodeTokenKind.Control], ["+", CodeTokenKind.Control], ["1.", CodeTokenKind.Control], ["2.", CodeTokenKind.Control]]],
    ["a link's text and address with their brackets as a type, its title as a string", "a [b c](https://example.com/d \"e\") f",
      [["[b c](https://example.com/d", CodeTokenKind.Type], ["\"e\"", CodeTokenKind.String], [")", CodeTokenKind.Type]]],
    ["an image as a type, its exclamation mark included", "![a](b.png)", [["![a](b.png)", CodeTokenKind.Type]]],
    ["an address in angle brackets as a type", "a <https://example.com/b> c", [["<https://example.com/b>", CodeTokenKind.Type]]],
    ["a link to a reference and the reference's own line as a type", "[a][b]\n\n[b]: https://example.com/c",
      [["[a][b]", CodeTokenKind.Type], ["[b]", CodeTokenKind.Type], ["https://example.com/c", CodeTokenKind.Type]]],
    ["code and bold text inside a link by their own kinds", "[`a` b **c**](d)",
      [["[", CodeTokenKind.Type], ["`a`", CodeTokenKind.String], ["b", CodeTokenKind.Type], ["**", CodeTokenKind.Keyword], ["c", CodeTokenKind.Type], ["**", CodeTokenKind.Keyword], ["](d)", CodeTokenKind.Type]]]
  ] as const)
    it(`colors in Markdown source ${name}`, async () => {
      const tokenizer = new CodeTokenizer(shiki, CodeTokenizer.primitiveOf(shiki, engine));
      await tokenizer.loadAsync((await import("@shikijs/langs/markdown")).default);
      const tokens = tokenizer.tokenize(source, "markdown", Resources.codeNoTokenizeTimeLimit);
      tokenizer.dispose();

      const joined: [string, CodeTokenKind][] = [];
      let end = 0;
      for (const token of tokens) {
        const last = joined.at(-1);
        if (last !== undefined && last[1] === token.kind && token.start === end)
          last[0] += token.text;
        else
          joined.push([token.text, token.kind]);
        end = token.start + token.text.length;
      }
      expect(joined.map(([text, kind]) => [text.trim(), kind])).toEqual(expected);
    });
});
