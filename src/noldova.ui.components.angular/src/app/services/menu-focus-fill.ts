/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type FocusOrigin, InputModalityDetector } from "@angular/cdk/a11y";
import { CdkMenu, type Menu } from "@angular/cdk/menu";
import { DestroyRef, Injectable, type Signal, type WritableSignal, inject, signal } from "@angular/core";

import "@noldova/context.core";

import { DomResources } from "../../dom-resources.js";
import { Resources } from "../../resources.js";

// Whether a menu's focused row shows its fill. The browser's :focus-visible takes a focus moved from a text field as one from the keyboard, also
// after a press of the mouse, so a menu the pointer opened keeps its focused row quiet until a key is pressed.
@Injectable()
export class MenuFocusFill {
  private static readonly fills: WeakMap<Menu, MenuFocusFill> = new WeakMap<Menu, MenuFocusFill>();

  private readonly modality: InputModalityDetector = inject(InputModalityDetector);
  private readonly isPointerFocus: WritableSignal<boolean> = signal(false);

  public readonly isQuiet: Signal<boolean> = this.isPointerFocus.asReadonly();

  public constructor() {
    MenuFocusFill.fills.set(inject(CdkMenu, { self: true }), this);
    const keys = this.modality.modalityDetected.subscribe(modality => {
      if (modality === Resources.keyboardModality)
        this.isPointerFocus.set(false);
    });
    inject(DestroyRef).onDestroy(() => keys.unsubscribe());
  }

  // For a caller that knows what opened the menu: the pointer counts also where this document saw no press, as one forwarded from a native view.
  public static focusFirst(menu: Menu | undefined, origin: FocusOrigin): void {
    if (Object.isUndefined(menu))
      return;
    menu.focusFirstItem(origin);
    if (origin === Resources.mouseFocusOrigin || origin === Resources.touchFocusOrigin)
      MenuFocusFill.fills.get(menu)?.isPointerFocus.set(true);
  }

  // Of the origin the CDK gives the menu its focus with. It takes Enter on a button for a click of the mouse, so the last input counts too.
  public take(origin: FocusOrigin | undefined): void {
    const last = this.modality.mostRecentModality;
    this.isPointerFocus.set(origin !== DomResources.keyboardFocusOrigin && (last === Resources.mouseModality || last === Resources.touchModality));
  }
}
