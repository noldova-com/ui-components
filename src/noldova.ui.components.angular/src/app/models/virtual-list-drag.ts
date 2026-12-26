/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { VirtualListDragRow } from "./virtual-list-drag-row.js";

export class VirtualListDrag {
  public readonly rows: readonly VirtualListDragRow[];
  public readonly thumb: number;
  public readonly isHeld: boolean;

  public constructor(rows: readonly VirtualListDragRow[], thumb: number, isHeld: boolean) {
    this.rows = rows;
    this.thumb = thumb;
    this.isHeld = isHeld;
  }

  public get isRead(): boolean {
    return this.rows.every(t => t.isRead);
  }

  public get isDrawn(): boolean {
    return this.rows.every(t => t.isDrawn);
  }
}
