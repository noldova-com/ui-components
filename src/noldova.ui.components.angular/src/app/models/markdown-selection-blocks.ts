/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { MarkdownSelectionBlock } from "./markdown-selection-block.js";
import { MarkdownSelectionChoice } from "./markdown-selection-choice.js";
import { MarkdownSelectionResources } from "./markdown-selection.resources.js";

// Collects a selection's text in the order shown: text that runs on goes into one line until a block ends it. In Markdown, the start of a
// line that would read as a mark gets a backslash; other text stays as it is.
export class MarkdownSelectionBlocks {
  private readonly ended: MarkdownSelectionBlock[] = [];
  private readonly isMarkdown: boolean;
  private line: string = String.empty;
  private choices: MarkdownSelectionChoice[] = [];
  private mark: string = String.empty;
  private markEnd: number = -1;

  public constructor(isMarkdown: boolean) {
    this.isMarkdown = isMarkdown;
  }

  public addText(text: string): void {
    const words = this.line.length === 0 || /\s$/u.test(this.line) ? text.replace(/^ +/u, String.empty) : text;
    this.line = this.isMarkdown ? MarkdownSelectionBlocks.append(this.line, words) : this.line + words;
  }

  // Text in a mark, such as bold's stars. Two texts side by side in the same mark become one, since their stars would pair up otherwise.
  public addMarked(text: string, mark: string): void {
    const words = text.trim();
    if (words.length === 0) {
      this.addText(text);
      return;
    }
    this.addText(text.slice(0, text.length - text.trimStart().length));
    if (this.mark === mark && this.markEnd === this.line.length) {
      this.line = this.line.slice(0, -mark.length);
      this.addText(words + mark);
    }
    else
      this.addText(mark + words + mark);
    this.mark = mark;
    this.markEnd = this.line.length;
    this.addText(text.slice(text.trimEnd().length));
  }

  // A bare web address, which text right beside it would join.
  public addAddress(address: string, link: string): void {
    this.addChoice(address, link, MarkdownSelectionResources.beforeAddressPattern, MarkdownSelectionResources.afterAddressPattern);
  }

  // A formula between dollars, which a dollar before them or a digit after them keeps from being one.
  public addDollarMath(math: string, bracketedMath: string): void {
    this.addChoice(math, bracketedMath, MarkdownSelectionResources.beforeDollarPattern, MarkdownSelectionResources.afterDollarPattern);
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
    if (this.ended.length === 0) {
      this.choose();
      return this.line;
    }
    this.endLine();
    return this.ended.map(t => t.text).join(MarkdownSelectionResources.space);
  }

  private addChoice(short: string, full: string, before: RegExp, after: RegExp): void {
    this.choices.push(new MarkdownSelectionChoice(this.line.length, short, full, before, after));
    this.addText(short);
  }

  // Goes from the line's end to its start, so the text after each part has its last form.
  private choose(): void {
    for (const choice of this.choices.toReversed()) {
      const [before, after] = [this.line.slice(0, choice.start), this.line.slice(choice.end)];
      if (!choice.isShortBetween(before, after))
        this.line = MarkdownSelectionBlocks.append(before, choice.full) + after;
    }
    this.choices = [];
    this.markEnd = -1;
  }

  private endLine(): void {
    this.choose();
    const text = this.isMarkdown ? MarkdownSelectionBlocks.markdownOf(this.line) : this.line.replace(MarkdownSelectionResources.emptyLinesPattern, String.empty);
    this.line = String.empty;
    if (text.length > 0)
      this.ended.push(new MarkdownSelectionBlock(text, false));
  }

  private static append(line: string, text: string): string {
    return text.startsWith(MarkdownSelectionResources.linkStart) && line.endsWith(MarkdownSelectionResources.exclamationMark)
      ? line.slice(0, -1) + MarkdownSelectionResources.escapedExclamationMark + text : line + text;
  }

  private static markdownOf(line: string): string {
    return line.replace(MarkdownSelectionResources.lineEndPattern, String.empty).trim()
      .replace(MarkdownSelectionResources.lineStartPattern, MarkdownSelectionResources.escapedLineStart)
      .replace(MarkdownSelectionResources.numberedLinePattern, MarkdownSelectionResources.escapedLineStart);
  }
}
