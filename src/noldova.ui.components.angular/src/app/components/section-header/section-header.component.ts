/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { NgTemplateOutlet } from "@angular/common";
import { Component, type ElementRef, type Signal, type WritableSignal, afterEveryRender, afterRenderEffect, computed, contentChildren, inject, input, model, signal, viewChild }
  from "@angular/core";

import "@noldova/context.core";

import { SectionHeaderCaretPosition } from "../../enums/section-header-caret-position.js";
import type { IResizeObservers } from "../../interfaces/i-resize-observers.js";
import type { IconName } from "../../models/icon-name.js";
import { ResizeTokens } from "../../models/resize-tokens.js";
import { TooltipDirective } from "../tooltip/tooltip.directive.js";
import { SectionHeaderActionDirective } from "./section-header-action.directive.js";
import { SectionHeaderDetailDirective } from "./section-header-detail.directive.js";
import { SectionHeaderResources } from "./section-header.resources.js";

@Component({
  selector: "nol-section-header",
  templateUrl: "./section-header.component.html",
  styleUrl: "./section-header.component.css",
  imports: [NgTemplateOutlet, TooltipDirective],
  host: {
    "class": "nol-section-header",
    "[attr.role]": "hasEnd() ? null : 'heading'",
    "[attr.aria-level]": "hasEnd() ? null : level()",
    "[class.nol-section-header-with-actions]": "hasEnd()",
    "[class.nol-section-header-actions-shown]": "actionsShown()",
    "[class.nol-section-header-caret-start]": "caretAtStart()",
    "[class.nol-section-header-with-icon]": "!!icon()",
    "[class.nol-section-header-collapsible]": "collapsible()",
    "[class.nol-section-header-uppercase]": "uppercase()",
    "[class.nol-section-header-quiet]": "quiet()",
    "[class.nol-section-header-collapsed]": "collapsible() && !expanded()"
  }
})
export class SectionHeaderComponent {
  protected readonly partResources: typeof SectionHeaderResources = SectionHeaderResources;

  public readonly label = input.required<string>();
  public readonly level = input<number>(SectionHeaderResources.sectionHeaderLevel);
  public readonly icon = input<IconName | null>(null);
  public readonly collapsible = input<boolean>(false);
  public readonly uppercase = input<boolean>(false);
  public readonly quiet = input<boolean>(false);
  public readonly controls = input<string | null>(null);
  public readonly actionsShown = input<boolean>(false);
  public readonly caretPosition = input<SectionHeaderCaretPosition>(SectionHeaderCaretPosition.End);
  public readonly expanded = model<boolean>(true);

  private readonly observers: IResizeObservers = inject(ResizeTokens.observers);
  private readonly actions: Signal<readonly SectionHeaderActionDirective[]> = contentChildren(SectionHeaderActionDirective);
  private readonly details: Signal<readonly SectionHeaderDetailDirective[]> = contentChildren(SectionHeaderDetailDirective);
  private readonly detail: Signal<ElementRef<HTMLElement> | undefined> = viewChild<ElementRef<HTMLElement>>("detail");
  private readonly detailText: Signal<ElementRef<HTMLElement> | undefined> = viewChild<ElementRef<HTMLElement>>("detailText");
  private readonly isCountHidden: WritableSignal<boolean> = signal(false);
  protected readonly count: WritableSignal<string | null> = signal(null);
  protected readonly hiddenCount: Signal<string | null> = computed(() => this.isCountHidden() ? this.count() : null);
  protected readonly hasActions: Signal<boolean> = computed(() => this.actions().length > 0);
  protected readonly hasDetail: Signal<boolean> = computed(() => this.details().length > 0);
  protected readonly hasEnd: Signal<boolean> = computed(() => this.hasActions() || this.hasDetail());
  protected readonly caretAtStart: Signal<boolean> = computed(() => this.caretPosition() === SectionHeaderCaretPosition.Start);

  public constructor() {
    afterEveryRender({ read: () => this.readDetail() });
    afterRenderEffect(onCleanup => {
      const detail = this.detail()?.nativeElement;
      const text = this.detailText()?.nativeElement;
      if (Object.isUndefined(detail) || Object.isUndefined(text) || Object.isNull(this.count()))
        return;
      const observer = this.observers.create(() => {
        const line = detail.getBoundingClientRect();
        // A hidden count sits a line lower; half a line of room keeps the rounding of a zoomed page out of it.
        this.isCountHidden.set(text.getBoundingClientRect().top > (line.top + line.bottom) / 2);
      });
      observer.observe(detail);
      observer.observe(text);
      onCleanup(() => observer.disconnect());
    });
  }

  protected toggle(): void {
    this.expanded.set(!this.expanded());
  }

  private readDetail(): void {
    const text = this.detailText()?.nativeElement.textContent.trim();
    this.count.set(!Object.isUndefined(text) && SectionHeaderResources.sectionHeaderCountPattern.test(text) ? text : null);
  }
}
