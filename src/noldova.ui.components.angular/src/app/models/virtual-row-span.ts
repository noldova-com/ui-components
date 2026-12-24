/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// The rows a selection starts and ends in, by their places in the list.
export class VirtualRowSpan {
  public readonly first: number;
  public readonly last: number;

  public constructor(first: number, last: number) {
    this.first = first;
    this.last = last;
  }

  public afterInsert(at: number, count: number): VirtualRowSpan {
    return new VirtualRowSpan(this.first >= at ? this.first + count : this.first, this.last >= at ? this.last + count : this.last);
  }

  // Null once a row the selection starts or ends in is gone.
  public afterRemove(at: number, count: number): VirtualRowSpan | null {
    if (VirtualRowSpan.isWithin(this.first, at, count) || VirtualRowSpan.isWithin(this.last, at, count))
      return null;
    return new VirtualRowSpan(this.first >= at ? this.first - count : this.first, this.last >= at ? this.last - count : this.last);
  }

  private static isWithin(index: number, at: number, count: number): boolean {
    return index >= at && index < at + count;
  }
}
