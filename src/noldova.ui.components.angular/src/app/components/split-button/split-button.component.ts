/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, ElementRef, type Signal, type TemplateRef, computed, effect, inject, input, output, viewChild } from "@angular/core";

import "@noldova/context.core";

import { OverlayAlignment } from "../../enums/overlay-alignment.js";
import type { IconName } from "../../models/icon-name.js";
import { OverlaySide } from "../../models/overlay-side.js";
import { TooltipDefaults } from "../../models/tooltip-defaults.js";
import { BusyGuard } from "../../services/busy-guard.js";
import { DomResources } from "../../../dom-resources.js";
import { IconButtonComponent } from "../icon-button/icon-button.component.js";
import { MenuTriggerDirective } from "../menu/menu-trigger.directive.js";
import { SpinnerComponent } from "../spinner/spinner.component.js";
import { SplitButtonResources } from "./split-button.resources.js";
import { TooltipDirective } from "../tooltip/tooltip.directive.js";

@Component({
  selector: "nol-split-button",
  imports: [IconButtonComponent, MenuTriggerDirective, SpinnerComponent, TooltipDirective],
  templateUrl: "./split-button.component.html",
  styleUrl: "./split-button.component.css",
  host: {
    "class": "nol-split-button",
    "[class.nol-split-button-busy]": "busy()",
    "[class.nol-split-button-filled]": "isFilled()",
    "[class.nol-split-button-disabled]": "isFilled() && disabled()"
  }
})
export class SplitButtonComponent {
  private readonly arrowMenu = viewChild(MenuTriggerDirective);

  protected readonly domResources: typeof DomResources = DomResources;
  protected readonly partResources: typeof SplitButtonResources = SplitButtonResources;
  protected readonly isFilled: Signal<boolean> = computed(() => Object.isNull(this.icon()));

  public readonly icon = input<IconName | null>(null);
  public readonly label = input.required<string>();
  public readonly tooltip = input<string | null>(null);
  public readonly menuLabel = input.required<string>();
  public readonly menu = input.required<TemplateRef<unknown> | null>();
  public readonly menuAlignment = input<OverlayAlignment>(OverlayAlignment.Start);
  public readonly tooltipSide = input<OverlaySide>(TooltipDefaults.standard.side);
  public readonly disabled = input<boolean>(false);
  public readonly busy = input<boolean>(false);
  public readonly triggered = output<void>();

  public constructor() {
    BusyGuard.watch(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.busy());
    effect(() => {
      if (this.isFilled() && this.disabled())
        this.arrowMenu()?.close();
    });
  }

  protected trigger(): void {
    if (!this.disabled())
      this.triggered.emit();
  }
}
