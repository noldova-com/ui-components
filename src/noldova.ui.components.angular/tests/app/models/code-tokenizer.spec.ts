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
});
