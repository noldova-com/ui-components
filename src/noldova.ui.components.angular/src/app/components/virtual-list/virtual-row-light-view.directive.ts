/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Directive, ElementRef, type OnChanges, type OnDestroy, inject, input } from "@angular/core";
import "@noldova/context.core";

import type { VirtualRowLight } from "../../models/virtual-row-light.js";
import { VirtualListResources } from "./virtual-list.resources.js";

// Puts a light row's element in the row. Tab passes over its controls, since the focus would leave the page with them as the row becomes full.
@Directive({ selector: "[nolVirtualRowLightView]" })
export class VirtualRowLightViewDirective implements OnChanges, OnDestroy {
  public readonly light = input.required<VirtualRowLight>({ alias: "nolVirtualRowLightView" });
  private readonly place: Node = inject<ElementRef<Node>>(ElementRef).nativeElement;
  private shown: Element | null = null;

  public ngOnChanges(): void {
    this.shown?.remove();
    this.shown = this.light().element;
    for (const control of this.shown.querySelectorAll<HTMLElement>(VirtualListResources.virtualListControlSelector))
      control.tabIndex = -1;
    this.place.parentNode?.insertBefore(this.shown, this.place);
  }

  public ngOnDestroy(): void {
    this.shown?.remove();
  }
}
