/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { MarkdownIt } from "markdown-it";

import "@noldova/context.core";

import { MarkdownRangesResources } from "./markdown-ranges.resources.js";
import { TextSpan } from "./text-span.js";

// The parts of a Markdown source a preview doesn't show as text: each inline link's or image's `](destination "title")`, its ends found by the
// parser's own destination and title rules, so an address with balanced parentheses or in angle brackets is whole. Code spans and fenced code
// are passed over, since what looks like a link there is shown as written, and so is a backslash-escaped sign. A `](` is an address only
// after a `[` of the same paragraph opened its label, so a stray `](` or one after an escaped `\[` is shown as written.
export class MarkdownLinkAddresses {
  private readonly source: string;
  private readonly helpers: MarkdownIt["helpers"];
  private readonly spans: TextSpan[] = [];
  private fence: string | null = null;
  private labels: number = 0;

  private constructor(source: string, helpers: MarkdownIt["helpers"]) {
    this.source = source;
    this.helpers = helpers;
  }

  public static of(source: string, helpers: MarkdownIt["helpers"]): readonly TextSpan[] {
    const addresses = new MarkdownLinkAddresses(source, helpers);
    addresses.scan();
    return addresses.spans;
  }

  private scan(): void {
    let index = 0;
    while (index < this.source.length) {
      if (index === 0 || this.source[index - 1] === "\n") {
        if (this.isBlankLine(index))
          this.labels = 0;
        const skipped = this.skipFenceLine(index);
        if (skipped !== index) {
          this.labels = 0;
          index = skipped;
          continue;
        }
      }
      index = this.next(index);
    }
  }

  // Passes over a line that opens or closes fenced code, or lies inside it, and answers where the next line starts; any other line stays.
  private skipFenceLine(start: number): number {
    const lineEnd = this.source.indexOf("\n", start);
    const end = lineEnd < 0 ? this.source.length : lineEnd + 1;
    const line = this.source.slice(start, end);
    const match = MarkdownRangesResources.markdownFencePattern.exec(line);
    const marker = Object.isNull(match) ? null : match[0].trim();
    if (Object.isNull(this.fence)) {
      if (Object.isNull(marker))
        return start;
      this.fence = marker;
    }
    else if (!Object.isNull(marker) && marker[0] === this.fence[0] && marker.length >= this.fence.length && line.trim() === marker)
      this.fence = null;
    return end;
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

  private isBlankLine(start: number): boolean {
    const lineEnd = this.source.indexOf("\n", start);
    return this.source.slice(start, lineEnd < 0 ? this.source.length : lineEnd).trim().length === 0;
  }

  // A run of backticks opens a code span that the next run of the same length closes; with none, the run is shown as written.
  private skipCode(index: number): number {
    let end = index;
    while (this.source[end] === "`")
      end++;
    const run = this.source.slice(index, end);
    let close = this.source.indexOf(run, end);
    while (close >= 0) {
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
    const max = this.source.length;
    const destination = this.helpers.parseLinkDestination(this.source, this.skipSpace(index + 2), max);
    if (!destination.ok)
      return index + 1;
    let position = this.skipSpace(destination.pos);
    if (position > destination.pos) {
      const title = this.helpers.parseLinkTitle(this.source, position, max);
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
    while (position < this.source.length && MarkdownRangesResources.markdownAddressSpacePattern.test(this.source.charAt(position)))
      position++;
    return position;
  }
}
