/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { MarkdownIt, Token } from "markdown-it";

import "@noldova/context.core";

import { Resources } from "../../resources.js";
import { MarkdownRangesResources } from "./markdown-ranges.resources.js";
import { TextSpan } from "./text-span.js";

// The parts of a Markdown source a preview doesn't show as text: each reference definition, by the lines the parser read it from, and each
// inline link's or image's `](destination "title")`, its ends found by the parser's own destination and title rules, so an address with
// balanced parentheses or in angle brackets is whole. Addresses are looked for only in the lines of the blocks the parser reads as inline
// text, so indented or fenced code, shown as written, is passed over, and so are code spans and backslash-escaped signs. A `](` is an address
// only after a `[` of the same block opened its label, so a stray `](`, one after an escaped `\[`, or one after a label another block or list
// item opened is shown as written.
export class MarkdownLinkAddresses {
  private readonly source: string;
  private readonly helpers: MarkdownIt["helpers"];
  private readonly lineStarts: number[] = [0];
  private readonly spans: TextSpan[] = [];
  private labels: number = 0;
  private end: number = 0;

  private constructor(source: string, helpers: MarkdownIt["helpers"]) {
    this.source = source;
    this.helpers = helpers;
    for (let index = source.indexOf(Resources.markdownLineBreak); index >= 0; index = source.indexOf(Resources.markdownLineBreak, index + 1))
      this.lineStarts.push(index + 1);
  }

  public static of(source: string, parser: MarkdownIt): readonly TextSpan[] {
    const addresses = new MarkdownLinkAddresses(source, parser.helpers);
    addresses.scan(parser.parse(source, {}));
    return addresses.spans;
  }

  // A token without lines of its own, as a table's cell is, lies in the lines of the last token that has them, and each block's lines are
  // read once, so a table row's cells are read together.
  private scan(tokens: readonly Token[]): void {
    let lines: [number, number] = [0, 0];
    let read = -1;
    for (const token of tokens) {
      if (!Object.isNull(token.map))
        lines = token.map;
      if (token.type === Resources.markdownDefinitionType)
        this.spans.push(new TextSpan(this.lineStart(lines[0]), this.lineStart(lines[1])));
      else if (token.type === Resources.markdownInlineType && lines[0] > read) {
        read = lines[0];
        this.scanBlock(this.lineStart(lines[0]), this.lineStart(lines[1]));
      }
    }
  }

  private scanBlock(start: number, end: number): void {
    this.labels = 0;
    this.end = end;
    let index = start;
    while (index < end)
      index = this.next(index);
  }

  private lineStart(line: number): number {
    return this.lineStarts.at(line) ?? this.source.length;
  }

  private next(index: number): number {
    const sign = this.source[index];
    if (sign === "\\")
      return index + 2;
    if (sign === "`")
      return this.skipCode(index);
    if (sign === "[") {
      this.labels++;
      return index + 1;
    }
    if (sign !== "]" || this.labels === 0)
      return index + 1;
    this.labels--;
    return this.source[index + 1] === "(" ? this.readAddress(index) : index + 1;
  }

  // A run of backticks opens a code span that the next run of the same length in its block closes; with none, the run is shown as written.
  private skipCode(index: number): number {
    let end = index;
    while (this.source[end] === "`")
      end++;
    const run = this.source.slice(index, end);
    let close = this.source.indexOf(run, end);
    while (close >= 0 && close < this.end) {
      let after = close + run.length;
      if (this.source[after] !== "`")
        return after;
      while (this.source[after] === "`")
        after++;
      close = this.source.indexOf(run, after);
    }
    return end;
  }

  private readAddress(index: number): number {
    const destination = this.helpers.parseLinkDestination(this.source, this.skipSpace(index + 2), this.end);
    if (!destination.ok)
      return index + 1;
    let position = this.skipSpace(destination.pos);
    if (position > destination.pos) {
      const title = this.helpers.parseLinkTitle(this.source, position, this.end);
      if (title.ok)
        position = this.skipSpace(title.pos);
    }
    if (this.source[position] !== ")")
      return index + 1;
    this.spans.push(new TextSpan(index, position + 1));
    return position + 1;
  }

  private skipSpace(index: number): number {
    let position = index;
    while (position < this.end && MarkdownRangesResources.markdownAddressSpacePattern.test(this.source.charAt(position)))
      position++;
    return position;
  }
}
