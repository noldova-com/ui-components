/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */


// A part of a line with two spellings: the short one, which Markdown reads only beside some text, and the full one, which it always reads.
export class MarkdownSelectionChoice {
  public readonly start: number;
  public readonly short: string;
  public readonly full: string;
  private readonly before: RegExp;
  private readonly after: RegExp;

  public constructor(start: number, short: string, full: string, before: RegExp, after: RegExp) {
    this.start = start;
    this.short = short;
    this.full = full;
    this.before = before;
    this.after = after;
  }

  public get end(): number {
    return this.start + this.short.length;
  }

  public isShortBetween(before: string, after: string): boolean {
    return this.before.test(before) && this.after.test(after);
  }
}
