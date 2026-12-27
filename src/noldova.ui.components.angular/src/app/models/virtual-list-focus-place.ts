/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Where what the focus landed on lies in the rows, in the scroll position's pixels.
export class VirtualListFocusPlace {
  public readonly top: number;
  public readonly bottom: number;

  public constructor(top: number, bottom: number) {
    this.top = top;
    this.bottom = bottom;
  }

  public isShown(viewTop: number, viewHeight: number): boolean {
    return this.bottom > viewTop && this.top < viewTop + viewHeight;
  }

  // The browser rounds a scroll to whole pixels, so up to one of them can be cut off.
  public isWhole(viewTop: number, viewHeight: number): boolean {
    return this.top >= viewTop - 1 && this.bottom <= viewTop + viewHeight + 1;
  }
}
