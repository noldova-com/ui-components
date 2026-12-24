/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

// The rows a selection starts and ends in, by their places in the list, or null on a side where it goes on outside the list.
export class VirtualRowSpan {
  public readonly first: number | null;
  public readonly last: number | null;

  public constructor(first: number | null, last: number | null) {
    this.first = first;
    this.last = last;
  }

  // The first of the rows that are selected whole.
  public get start(): number {
    return Object.isNull(this.first) ? 0 : this.first + 1;
  }

  // The place after the last of the rows that are selected whole, in a list of this many rows.
  public endIn(count: number): number {
    return this.last ?? count;
  }

  public endsBefore(index: number): boolean {
    return !Object.isNull(this.last) && this.last < index;
  }

  public afterInsert(at: number, count: number): VirtualRowSpan {
    return new VirtualRowSpan(VirtualRowSpan.move(this.first, at, count), VirtualRowSpan.move(this.last, at, count));
  }

  // Null once a row the selection starts or ends in is gone.
  public afterRemove(at: number, count: number): VirtualRowSpan | null {
    if (VirtualRowSpan.isWithin(this.first, at, count) || VirtualRowSpan.isWithin(this.last, at, count))
      return null;
    return new VirtualRowSpan(VirtualRowSpan.move(this.first, at, -count), VirtualRowSpan.move(this.last, at, -count));
  }

  private static move(index: number | null, at: number, by: number): number | null {
    return Object.isNull(index) || index < at ? index : index + by;
  }

  private static isWithin(index: number | null, at: number, count: number): boolean {
    return !Object.isNull(index) && index >= at && index < at + count;
  }
}
