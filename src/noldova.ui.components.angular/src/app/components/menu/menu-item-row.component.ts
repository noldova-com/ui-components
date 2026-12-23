/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Directionality } from "@angular/cdk/bidi";
import { CdkMenu, CdkMenuItem } from "@angular/cdk/menu";
import { Component, DestroyRef, ElementRef, type Signal, contentChild, contentChildren, inject } from "@angular/core";

import "@noldova/context.core";

import { DomResources } from "../../../dom-resources.js";
import { ElementDirectionality } from "../../services/element-directionality.js";
import { MenuItemActionDirective } from "./menu-item-action.directive.js";
import { MenuItemRowResources } from "./menu-item-row.resources.js";
import { MenuItemComponent } from "./menu-item.component.js";

@Component({
  selector: "nol-menu-item-row",
  templateUrl: "./menu-item-row.component.html",
  styleUrl: "./menu-item-row.component.css",
  providers: [ElementDirectionality.provide()],
  host: {
    "role": "none",
    "[style.--nol-menu-item-action-count]": "actions().length"
  }
})
export class MenuItemRowComponent {
  private readonly item: Signal<CdkMenuItem> = contentChild.required(MenuItemComponent, { read: CdkMenuItem });
  protected readonly actions: Signal<readonly CdkMenuItem[]> = contentChildren(MenuItemActionDirective, { read: CdkMenuItem });

  public constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const direction = inject(Directionality, { self: true });
    const menu = inject(CdkMenu);
    const move = (event: KeyboardEvent): void => {
      if (!MenuItemRowResources.sideKeys.includes(event.key) || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey)
        return;
      const stops = [this.item(), ...this.actions()];
      const from = stops.findIndex(t => t._elementRef.nativeElement === event.target);
      const isForward = (event.key === MenuItemRowResources.arrowRightKey) === (direction.value === DomResources.leftToRightDirection);
      const next = stops[from + (isForward ? 1 : -1)];
      if (Object.isUndefined(next) || isForward && from === 0 && this.item().hasMenu)
        return;
      event.preventDefault();
      event.stopPropagation();
      menu.setActiveMenuItem(next);
    };
    host.addEventListener(DomResources.keydownEvent, move, true);
    inject(DestroyRef).onDestroy(() => host.removeEventListener(DomResources.keydownEvent, move, true));
  }
}
