/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { Resources } from "../../resources.js";
import { MarkdownPlainTextResources } from "./markdown-plain-text.resources.js";

// A Markdown text as a reader takes it in, without its marks, for the moment before the parser that draws it is there. It reads each line once and by itself,
// so it's right for what most texts hold and no parser: a mark it doesn't know stays as written.
export class MarkdownPlainText {
  public static of(text: string): string {
    const lines: string[] = [];
    let fence: string | null = null;
    for (const line of text.split(Resources.markdownLineBreak)) {
      const [, mark = String.empty, rest = String.empty] = MarkdownPlainTextResources.markdownFenceLine.exec(line) ?? [];
      if (!Object.isNull(fence)) {
        if (mark.startsWith(fence) && String.isNullOrWhitespace(rest))
          fence = null;
        else
          lines.push(line);
      }
      else if (mark.length > 0)
        fence = mark;
      else if (!MarkdownPlainTextResources.markdownRuleLine.test(line) && !MarkdownPlainText.isTableRule(line))
        lines.push(MarkdownPlainText.lineWithout(line));
    }
    return lines.join(Resources.markdownLineBreak);
  }

  private static isTableRule(line: string): boolean {
    return MarkdownPlainTextResources.markdownTableRuleLine.test(line) && line.includes(MarkdownPlainTextResources.markdownTableEdge)
      && line.includes(MarkdownPlainTextResources.markdownTableRule);
  }

  private static lineWithout(line: string): string {
    return MarkdownPlainText.inlineWithout(line
      .replace(MarkdownPlainTextResources.markdownQuoteStart, String.empty)
      .replace(MarkdownPlainTextResources.markdownHeadingStart, String.empty)
      .replace(MarkdownPlainTextResources.markdownBulletStart, MarkdownPlainTextResources.markdownBullet));
  }

  private static inlineWithout(text: string): string {
    return Array.from(MarkdownPlainText.partsOf(text)).join(String.empty);
  }

  private static *partsOf(text: string): Generator<string> {
    let end = 0;
    for (const mark of text.matchAll(MarkdownPlainTextResources.markdownInlineMarks)) {
      const [whole, escaped, , code, label, starred, lined] = mark;
      const marked = label ?? starred ?? lined;
      yield text.slice(end, mark.index);
      yield escaped ?? code ?? (Object.isUndefined(marked) ? String.empty : MarkdownPlainText.inlineWithout(marked));
      end = mark.index + whole.length;
    }
    yield text.slice(end);
  }
}
