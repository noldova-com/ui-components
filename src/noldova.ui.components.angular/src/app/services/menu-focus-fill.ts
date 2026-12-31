/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type FocusOrigin, InputModalityDetector } from "@angular/cdk/a11y";
import { DestroyRef, Injectable, type Signal, type WritableSignal, inject, signal } from "@angular/core";

import { DomResources } from "../../dom-resources.js";
import { Resources } from "../../resources.js";

// Whether a menu's focused row shows its fill. The browser's :focus-visible takes a focus moved from a text field as one from the keyboard, also
// after a press of the mouse, so a menu the pointer opened keeps its focused row quiet until a key is pressed.
@Injectable()
export class MenuFocusFill {
  private readonly modality: InputModalityDetector = inject(InputModalityDetector);
  private readonly isPointerFocus: WritableSignal<boolean> = signal(false);

  public readonly isQuiet: Signal<boolean> = this.isPointerFocus.asReadonly();

  public constructor() {
    const keys = this.modality.modalityDetected.subscribe(modality => {
      if (modality === Resources.keyboardModality)
        this.isPointerFocus.set(false);
    });
    inject(DestroyRef).onDestroy(() => keys.unsubscribe());
  }

  // Of the origin the menu is given its focus with. Enter on a button reaches the menu as a click, so the last input counts too.
  public take(origin: FocusOrigin | undefined): void {
    const last = this.modality.mostRecentModality;
    this.isPointerFocus.set(origin !== DomResources.keyboardFocusOrigin && (last === Resources.mouseModality || last === Resources.touchModality));
  }
}
