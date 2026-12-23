/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { MarkdownSelectionBlock } from "./markdown-selection-block.js";
import { MarkdownSelectionResources } from "./markdown-selection.resources.js";

// Collects a selection's text in the order shown: text that runs on goes into one line until a block ends it. In Markdown, the start of a
// line that would read as a mark gets a backslash; other text stays as it is.
export class MarkdownSelectionBlocks {
  private readonly ended: MarkdownSelectionBlock[] = [];
  private readonly isMarkdown: boolean;
  private line: string = String.empty;

  public constructor(isMarkdown: boolean) {
    this.isMarkdown = isMarkdown;
  }

  public addText(text: string): void {
    if (this.isMarkdown && text.startsWith(MarkdownSelectionResources.linkStart) && this.line.endsWith(MarkdownSelectionResources.exclamationMark))
      this.line = this.line.slice(0, -1) + MarkdownSelectionResources.escapedExclamationMark;
    this.line += this.line.length === 0 || /\s$/u.test(this.line) ? text.replace(/^ +/u, String.empty) : text;
  }

  public addPreformatted(text: string): void {
    this.line += text;
  }

  public addBlocks(blocks: readonly MarkdownSelectionBlock[]): void {
    this.endLine();
    this.ended.push(...blocks);
  }

  public end(): readonly MarkdownSelectionBlock[] {
    this.endLine();
    return this.ended;
  }

  // The collected text as a part of a line, with the spaces at its ends, which belong outside a mark such as bold's stars.
  public endInline(): string {
    if (this.ended.length === 0)
      return this.line;
    this.endLine();
    return this.ended.map(t => t.text).join(MarkdownSelectionResources.space);
  }

  private endLine(): void {
    const text = this.isMarkdown ? MarkdownSelectionBlocks.markdownOf(this.line) : this.line.replace(MarkdownSelectionResources.emptyLinesPattern, String.empty);
    this.line = String.empty;
    if (text.length > 0)
      this.ended.push(new MarkdownSelectionBlock(text, false));
  }

  private static markdownOf(line: string): string {
    return line.replace(MarkdownSelectionResources.lineEndPattern, String.empty).trim()
      .replace(MarkdownSelectionResources.lineStartPattern, MarkdownSelectionResources.escapedLineStart)
      .replace(MarkdownSelectionResources.numberedLinePattern, MarkdownSelectionResources.escapedLineStart);
  }
}
