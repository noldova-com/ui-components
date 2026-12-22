/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type CdkMenuTriggerBase, MenuTracker } from "@angular/cdk/menu";
import { Injectable } from "@angular/core";

// The CDK's tracker keeps the trigger that opened last until another one opens, and with it the whole view around it,
// also once that view is gone (#610). This one lets go of a trigger once its menu closes.
@Injectable({ providedIn: "root" })
export class OpenMenuTracker extends MenuTracker {
  private current: CdkMenuTriggerBase | null = null;

  public override update(trigger: CdkMenuTriggerBase): void {
    if (this.current === trigger)
      return;
    this.current?.close();
    this.current = trigger;
  }

  public release(trigger: CdkMenuTriggerBase): void {
    if (this.current === trigger)
      this.current = null;
  }
}
