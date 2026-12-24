/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type Injector, type OutputEmitterRef, type Signal, afterNextRender } from "@angular/core";

// Asks the owner of a box's checked state for each change, and shows only the state the owner binds.
export class OwnedCheck {
  // The box takes the owner's state after the next render, not at once. Until then the bound input still has the state from before the change, so a
  // second click would ask for the same change again instead of turning it back. The render is asked for before the change goes out, as the owner may
  // remove the box on it.
  public static ask(box: HTMLInputElement, checked: Signal<boolean>, changed: OutputEmitterRef<boolean>, injector: Injector): void {
    afterNextRender({
      write: () => {
        box.checked = checked();
      }
    }, { injector });
    changed.emit(box.checked);
  }
}
