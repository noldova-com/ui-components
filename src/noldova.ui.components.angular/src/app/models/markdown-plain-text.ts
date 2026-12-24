/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { MarkdownPlainTextResources } from "./markdown-plain-text.resources.js";

// A Markdown text for the moment before its parser is there, without the marks that are sure to be some: those of bold text, of code in a line and of headings.
// It's no parser: where a sign could be the text's own, all of that part stays as written, and so does everything from the first fence on.
export class MarkdownPlainText {
  public static of(text: string): string {
    const fence = text.search(MarkdownPlainTextResources.markdownFence);
    const end = fence < 0 ? text.length : fence;
    return text.slice(0, end).split(MarkdownPlainTextResources.markdownParagraphBreak).map(t => MarkdownPlainText.withoutMarks(t))
      .join(MarkdownPlainTextResources.markdownParagraphBreak) + text.slice(end);
  }

  private static withoutMarks(paragraph: string): string {
    const ticks = paragraph.split(MarkdownPlainTextResources.markdownTick).length - 1;
    if (ticks % 2 !== 0 || MarkdownPlainTextResources.markdownUnsure.test(paragraph))
      return paragraph;
    return paragraph.replace(MarkdownPlainTextResources.markdownSureMarks, (_, code: string | undefined, bold: string = String.empty) =>
      code ?? bold.replaceAll(MarkdownPlainTextResources.markdownTick, String.empty));
  }
}
