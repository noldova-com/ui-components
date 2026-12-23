/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { VirtualRowLight } from "./virtual-row-light.js";

// A light row as the list drew it, with what it was drawn for. It holds no item, so an item swapped for a lighter one is let go.
export class VirtualLightRow {
  public readonly light: VirtualRowLight;
  public readonly index: number;
  public readonly previousEnd: string | null;

  public constructor(light: VirtualRowLight, index: number, previousEnd: string | null) {
    this.light = light;
    this.index = index;
    this.previousEnd = previousEnd;
  }

  public isFor(index: number, previousEnd: string | null): boolean {
    return this.index === index && this.previousEnd === previousEnd;
  }
}
