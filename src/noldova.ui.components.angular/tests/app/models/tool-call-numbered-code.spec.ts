/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { CodeTokenKind } from "../../../src/app/enums/code-token-kind";
import { CodeToken } from "../../../src/app/models/code-token";
import { ToolCallNumberedCode } from "../../../src/app/models/tool-call-numbered-code";

describe("ToolCallNumberedCode", () => {
  it("reads each line without its number prefix, by an arrow, a tab, a colon or a bar, and keeps a line without one whole", () => {
    const numbered = new ToolCallNumberedCode("     1→const a = 1;\n     2\tlet b;\n3:x\n10|y\nplain 4→\n");

    expect(numbered.code).toBe("const a = 1;\nlet b;\nx\ny\nplain 4→\n");
  });

  it("moves each token back past the prefixes up to its line, keeping its text and kind", () => {
    const numbered = new ToolCallNumberedCode("  1→let a\nplain\n  3→b");
    const tokens = [new CodeToken(0, "let", CodeTokenKind.Keyword), new CodeToken(6, "plain", CodeTokenKind.Variable), new CodeToken(12, "b", CodeTokenKind.Variable)];

    expect(numbered.tokensOf(tokens)).toEqual([new CodeToken(4, "let", CodeTokenKind.Keyword), new CodeToken(10, "plain", CodeTokenKind.Variable),
      new CodeToken(20, "b", CodeTokenKind.Variable)]);
    expect(numbered.tokensOf([])).toEqual([]);
  });

  it("reads empty text as one empty line", () => {
    expect(new ToolCallNumberedCode("").code).toBe("");
  });
});
