/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// How far the browser clamped a list's scroll at its end, and how far the list then moved from where the clamp left it, in whole pixels.
export class EndClamp {
  public readonly clamp: number;
  public readonly moved: number;

  public constructor(clamp: number, moved: number) {
    this.clamp = Math.round(clamp);
    this.moved = Math.round(moved);
  }
}
