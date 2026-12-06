/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { Resources } from "../../resources.js";
import { CodeLines } from "./code-lines.js";
import { CodeToken } from "./code-token.js";
import { ToolCallNumberedLine } from "./tool-call-numbered-line.js";

// A tool call's output whose lines start with their numbers: the code the highlighter reads, each line's number prefix taken out, and
// the highlighter's tokens moved back onto the shown text past each prefix, so the prefixes stay plain and the text stays as it was.
export class ToolCallNumberedCode {
  public readonly code: string;
  private readonly first: ToolCallNumberedLine = new ToolCallNumberedLine(0, 0);

  public constructor(text: string) {
    let code = String.empty;
    let shift = 0;
    let last = this.first;
    for (const line of CodeLines.split(text)) {
      const prefix = Resources.toolCallLineNumberPattern.exec(line)?.[0] ?? String.empty;
      shift += prefix.length;
      last.next = new ToolCallNumberedLine(code.length, shift);
      last = last.next;
      code += line.slice(prefix.length);
    }
    this.code = code;
  }

  public tokensOf(tokens: readonly CodeToken[]): readonly CodeToken[] {
    let line = this.first;
    return tokens.map(t => {
      while (!Object.isNull(line.next) && line.next.start <= t.start)
        line = line.next;
      return new CodeToken(t.start + line.shift, t.text, t.kind);
    });
  }
}
