/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// A line of a tool call's numbered output: where it starts in the code the highlighter reads, how far the number prefixes up to its own
// one move its tokens on the shown text, and the line after it.
export class ToolCallNumberedLine {
  public readonly start: number;
  public readonly shift: number;
  public next: ToolCallNumberedLine | null = null;

  public constructor(start: number, shift: number) {
    this.start = start;
    this.shift = shift;
  }
}
