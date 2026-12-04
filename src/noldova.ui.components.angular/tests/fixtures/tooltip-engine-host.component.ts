/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, ElementRef, inject, signal } from "@angular/core";

import { TooltipEngine } from "../../src/app/components/tooltip/tooltip-engine";
import type { ITooltipSource } from "../../src/app/interfaces/i-tooltip-source";
import { OverlaySide } from "../../src/app/models/overlay-side";

// An anchor that builds the engine for itself, as a tooltip directive does, with the inputs set by the spec.
@Component({
  selector: "button[engineAnchor]",
  template: `<span data-truncates style="display: block; overflow: hidden; white-space: nowrap" [style.width]="width()" [style.margin-inline-start]="indent()">{{ label() }}</span>`,
  host: { "type": "button", "style": "display: block" }
})
export class TooltipEngineAnchorComponent implements ITooltipSource {
  public readonly label = signal("Split");
  public readonly width = signal("20rem");
  public readonly indent = signal("0");
  public readonly text = signal("Split the group to the right");
  public readonly description = signal<string | null>(null);
  public readonly side = signal(OverlaySide.above);
  public readonly isDisabled = signal(false);
  public readonly isTruncatedOnly = signal(false);
  public readonly besideSelector = signal<string | null>(null);
  public readonly anchorSelector = signal<string | null>(null);
  public readonly engine: TooltipEngine = new TooltipEngine(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, this);
}

// A button before two engine anchors.
@Component({
  imports: [TooltipEngineAnchorComponent],
  template: `<button type="button" class="before">Before</button><button engineAnchor class="first"></button><button engineAnchor class="second"></button>`
})
export class TooltipEngineHostComponent {
}
