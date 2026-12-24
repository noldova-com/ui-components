/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { VirtualRowSpan } from "./virtual-row-span.js";

// The slots of the rows a selection starts and ends in, or null on a side where it goes on outside the list. The span is null when the selection's
// row was removed and the list can't tell which rows are left in it.
export class VirtualSelectionEdges {
  public readonly first: HTMLElement | null;
  public readonly last: HTMLElement | null;
  public readonly span: VirtualRowSpan | null;

  public constructor(first: HTMLElement | null, last: HTMLElement | null, span: VirtualRowSpan | null) {
    this.first = first;
    this.last = last;
    this.span = span;
  }
}
