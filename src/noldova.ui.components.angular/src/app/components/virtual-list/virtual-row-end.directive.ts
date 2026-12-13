/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DestroyRef, Directive, effect, inject, input, untracked } from "@angular/core";

import { VirtualListTokens } from "../../models/virtual-list-tokens.js";
import type { VirtualRowEnd } from "../../models/virtual-row-end.js";

@Directive({ selector: "[nolVirtualRowEnd]" })
export class VirtualRowEndDirective {
  public readonly end = input.required<string | null>({ alias: "nolVirtualRowEnd" });
  private readonly row: VirtualRowEnd | null = inject(VirtualListTokens.rowEnd, { optional: true });

  public constructor() {
    effect(() => {
      const end = this.end();
      untracked(() => this.row?.mark(this, end));
    });
    inject(DestroyRef).onDestroy(() => this.row?.release(this));
  }
}
