/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TestBed } from "@angular/core/testing";
import type { MockInstance } from "vitest";

import { CodeHighlighterTokens } from "../../../src/app/models/code-highlighter-tokens";
import { CodeSettledLines } from "../../../src/app/models/code-settled-lines";
import type { CodeToken } from "../../../src/app/models/code-token";
import { CodeHighlighter } from "../../../src/app/services/code-highlighter";
import { CodeHighlightingFixture } from "../../../src/testing/models/code-highlighting-fixture";
import { CodeHighlighterFixture } from "../../fixtures/code-highlighter.fixture";

describe("CodeHighlighter's time limit for a line", () => {
  const { signal, typescript } = CodeHighlighterFixture;

  let measured = 0;

  beforeEach(() => TestBed.configureTestingModule({ providers: [CodeHighlightingFixture.sharedShiki] }));

  afterEach(() => vi.restoreAllMocks());

  const timedAsync = async <T>(clock: () => number, work: () => Promise<T>): Promise<T> => {
    const now = vi.spyOn(Date, "now").mockImplementation(clock);
    try {
      return await work();
    }
    finally {
      now.mockRestore();
    }
  };

  const textsAfterAsync = async (elapsed: number): Promise<readonly string[]> => {
    const highlighter = TestBed.inject(CodeHighlighter);
    await highlighter.tokensAsync("let a;", typescript, signal);
    const times = [0];
    const tokens = await timedAsync(() => times.shift() ?? elapsed, () => highlighter.tokensAsync(`let a;${" ".repeat(++measured)}`, typescript, signal));
    return tokens.map(t => t.text);
  };

  it("stops a line that has taken longer than 500 ms, leaving the rest of it plain, when no limit is provided", async () => {
    expect([await textsAfterAsync(500), await textsAfterAsync(501)]).toEqual([["let", "a"], []]);
  });

  it("never stops a line when 0 is provided as its limit", async () => {
    TestBed.configureTestingModule({ providers: [{ provide: CodeHighlighterTokens.tokenizeTimeLimit, useValue: 0 }] });

    expect(await textsAfterAsync(Number.MAX_SAFE_INTEGER)).toEqual(["let", "a"]);
  });

  describe("on code that grows", () => {
    const text = "/**\n * A doc comment\n * over lines.\n */\nconst greeting = `Hello,\n${name}, a template\n  across lines`;\n/* a block\n   comment */ const b = \"string\"; // line\n"
      + "function f(a: number): string {\n\n  return /re\\/gex/.test(String(a)) ? 'x' : \"y\";\n}";
    const made = (): CodeHighlighter => TestBed.runInInjectionContext(() => new CodeHighlighter());
    const spyOnContinued = (): MockInstance<CodeSettledLines["isContinuedBy"]> => vi.spyOn(CodeSettledLines.prototype, "isContinuedBy");
    let continued: MockInstance<CodeSettledLines["isContinuedBy"]>;
    let probes = 0;
    const shown = (tokens: readonly CodeToken[]): string => tokens.map(t => `${t.start}:${t.kind}:${t.text}`).join("\n");

    const settledOfAsync = async (highlighter: CodeHighlighter): Promise<readonly string[]> => {
      continued.mockClear();
      await highlighter.tokensAsync(`probe${probes++}`, typescript, signal);
      return continued.mock.contexts.filter(t => t instanceof CodeSettledLines).map(t => t.code);
    };

    const wholeAsync = async (fresh: CodeHighlighter, code: string): Promise<readonly CodeToken[]> => {
      continued.mockReturnValue(false);
      try {
        return await fresh.tokensAsync(code, typescript, signal);
      }
      finally {
        continued.mockRestore();
        continued = spyOnContinued();
      }
    };

    beforeEach(() => {
      continued = spyOnContinued();
    });

    it("keeps none of the complete lines the time limit may have cut short, so the next update tokenizes them again", async () => {
      TestBed.overrideProvider(CodeHighlighterTokens.tokenizeTimeLimit, { useValue: 500 });
      const fresh = made();
      const streamed = made();
      const code = text.slice(0, text.lastIndexOf("\n") + 1);
      await streamed.tokensAsync("let warm = 1;", typescript, signal);
      let now = Date.now();
      const cut = await timedAsync(() => now += 1000, () => streamed.tokensAsync(code, typescript, signal));
      const kept = (await settledOfAsync(streamed)).length;
      const grown = await streamed.tokensAsync(`${code}x`, typescript, signal);

      expect([shown(cut) === shown(await wholeAsync(fresh, code)), kept, shown(grown) === shown(await wholeAsync(fresh, `${code}x`))])
        .toEqual([false, 0, true]);
    });
  });
});
