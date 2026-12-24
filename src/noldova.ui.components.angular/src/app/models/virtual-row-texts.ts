/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { VirtualRowCopy } from "./virtual-row-copy.js";

// The texts of a selection's whole rows, in their order, and the places of the rows the list can't give now.
export class VirtualRowTexts {
  public readonly copies: readonly VirtualRowCopy[];
  public readonly missing: readonly number[];

  public constructor(copies: readonly VirtualRowCopy[], missing: readonly number[]) {
    this.copies = copies;
    this.missing = missing;
  }
}
