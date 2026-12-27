/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, effect, inject, signal } from "@angular/core";

import { Resources } from "../../../resources.js";
import type { ITimeSource } from "../../interfaces/i-time-source.js";
import { ClockTokens } from "../../models/clock-tokens.js";
import { SpinnerComponent } from "./spinner.component.js";

// Nothing until a load has taken a while, then a spinner alone: what holds it leaves its room free and gives the name.
@Component({
  selector: "nol-late-spinner",
  templateUrl: "./late-spinner.component.html",
  styleUrl: "./late-spinner.component.css",
  imports: [SpinnerComponent]
})
export class LateSpinnerComponent {
  protected readonly isLate: WritableSignal<boolean> = signal(false);

  public constructor() {
    const timeSource = inject<ITimeSource>(ClockTokens.timeSource);
    effect(onCleanup => onCleanup(timeSource.after(() => this.isLate.set(true), Resources.lateSpinnerDelay)));
  }
}
