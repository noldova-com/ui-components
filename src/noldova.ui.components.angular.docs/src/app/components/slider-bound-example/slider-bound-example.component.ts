/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { SliderComponent } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-slider-bound-example",
  imports: [SliderComponent],
  templateUrl: "./slider-bound-example.component.html",
  styleUrl: "./slider-bound-example.component.css"
})
export class SliderBoundExampleComponent {
  protected readonly opacity: WritableSignal<number> = signal(80);
  protected readonly percent = (value: number): string => `${value}%`;
}
