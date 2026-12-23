/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// How a tool call's header fits its row: how many of its folds the parts need, and the widths a call in a call takes its indent from.
export class ToolCallFit {
  public readonly folds: number;
  public readonly foldedNeed: number;
  public readonly room: number;
  public readonly inset: number;

  public constructor(folds: number, foldedNeed: number, room: number, inset: number) {
    this.folds = folds;
    this.foldedNeed = foldedNeed;
    this.room = room;
    this.inset = inset;
  }
}
