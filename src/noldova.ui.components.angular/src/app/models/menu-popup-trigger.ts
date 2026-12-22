/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { OutputRef } from "@angular/core";

import type { IPopupTrigger } from "../interfaces/i-popup-trigger.js";

// A menu's trigger as a tooltip on its host reads it: open from the moment it says so, just before it attaches the menu.
export class MenuPopupTrigger implements IPopupTrigger {
  public readonly opened: OutputRef<void>;
  public readonly isOpen: () => boolean;

  public constructor(opened: OutputRef<void>, isOpen: () => boolean) {
    this.opened = opened;
    this.isOpen = isOpen;
  }
}
