/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";

import { SliderComponent } from "../../src/app/components/slider/slider.component";

@Component({
  imports: [SliderComponent],
  template: `
    <button type="button" class="before">Before</button>
    <div style="width: 20rem" [attr.dir]="direction()">
      <nol-slider label="Background opacity" [describedBy]="describedBy()" [min]="min()" [max]="max()" [step]="step()" [disabled]="disabled()" [format]="format()" [(value)]="value"
        (touch)="touches = touches + 1" />
    </div>
    <button type="button" class="after">After</button>
  `
})
export class SliderHostComponent {
  public readonly value = signal(50);
  public readonly min = signal(0);
  public readonly max = signal(100);
  public readonly step = signal(5);
  public readonly disabled = signal(false);
  public readonly format = signal<((value: number) => string) | null>(null);
  public readonly direction = signal<string | null>(null);
  public readonly describedBy = signal<string | null>(null);
  public touches: number = 0;
}
