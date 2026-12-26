/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class VirtualListDragRow {
  public readonly index: number;
  public readonly top: number;
  public readonly height: number;
  public readonly isRead: boolean;
  public readonly isDrawn: boolean;

  public constructor(index: number, top: number, height: number, isRead: boolean, isDrawn: boolean) {
    this.index = index;
    this.top = top;
    this.height = height;
    this.isRead = isRead;
    this.isDrawn = isDrawn;
  }
}
