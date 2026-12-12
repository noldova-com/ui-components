/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// A word of a Markdown source that a drawn word matched: its place among the source's words, and where it starts in the source.
export class MarkdownSourceWord {
  public readonly index: number;
  public readonly start: number;

  public constructor(index: number, start: number) {
    this.index = index;
    this.start = start;
  }
}
