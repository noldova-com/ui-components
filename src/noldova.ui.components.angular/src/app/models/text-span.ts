/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// A span of a text, from its first character to the one after its last.
export class TextSpan {
  public readonly start: number;
  public readonly end: number;

  public constructor(start: number, end: number) {
    this.start = start;
    this.end = end;
  }
}
