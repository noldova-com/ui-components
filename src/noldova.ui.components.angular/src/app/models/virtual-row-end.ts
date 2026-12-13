/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { VirtualRowEnds } from "./virtual-row-ends.js";

export class VirtualRowEnd {
  private readonly key: string;
  private readonly ends: VirtualRowEnds;

  public constructor(key: string, ends: VirtualRowEnds) {
    this.key = key;
    this.ends = ends;
  }

  public mark(owner: object, end: string | null): void {
    this.ends.mark(this.key, owner, end);
  }

  public release(owner: object): void {
    this.ends.release(this.key, owner);
  }
}
