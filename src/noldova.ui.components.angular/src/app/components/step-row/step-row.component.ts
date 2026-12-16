/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { NgTemplateOutlet } from "@angular/common";
import { Component, DestroyRef, ElementRef, Injector, type Signal, ViewEncapsulation, type WritableSignal, afterNextRender, afterRenderEffect, computed, effect, inject, input,
  model, signal, untracked, viewChild } from "@angular/core";

import "@noldova/context.core";

import type { IconName } from "../../models/icon-name.js";
import { OverlaySide } from "../../models/overlay-side.js";
import { TooltipDirective } from "../tooltip/tooltip.directive.js";
import { StepRowResources } from "./step-row.resources.js";

@Component({
  selector: "nol-step-row",
  imports: [NgTemplateOutlet, TooltipDirective],
  templateUrl: "./step-row.component.html",
  styleUrl: "./step-row.component.css",
  encapsulation: ViewEncapsulation.None,
  host: {
    "class": "nol-step-row",
    "[class.nol-step-row-open]": "isOpen()",
    "[class.nol-step-row-static]": "!opens()",
    "[class.nol-step-row-stacked]": "isStacked()",
    "[class.nol-step-row-endless]": "!hasEnd()",
    "[class.nol-step-row-with-icon]": "icon() !== null"
  }
})
export class StepRowComponent {
  private static count: number = 0;

  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector: Injector = inject(Injector);
  private readonly toggleElement: Signal<ElementRef<HTMLElement> | undefined> = viewChild<ElementRef<HTMLElement>>("toggleElement");
  private readonly sizer: Signal<ElementRef<HTMLElement> | undefined> = viewChild<ElementRef<HTMLElement>>("sizer");
  private readonly labelText: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("title");
  private readonly excerptText: Signal<ElementRef<HTMLElement> | undefined> = viewChild<ElementRef<HTMLElement>>("excerptText");
  private readonly arrow: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("arrow");
  private readonly end: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("end");
  private readonly isCut: WritableSignal<boolean> = signal(false);
  private readonly hasLines: Signal<boolean> = computed(() => [this.label(), this.excerpt() ?? String.empty].some(t => t.includes(StepRowResources.lineBreak)));

  protected readonly resources: typeof StepRowResources = StepRowResources;
  protected readonly id: string = `${StepRowResources.rowIdPrefix}${StepRowComponent.count++}`;
  protected readonly isStacked: WritableSignal<boolean> = signal(false);
  protected readonly hasEnd: WritableSignal<boolean> = signal(true);
  protected readonly opens: Signal<boolean> = computed(() => this.hasMore() || this.isCut() || this.hasLines());
  protected readonly isOpen: Signal<boolean> = computed(() => this.expanded() && this.opens());

  public readonly label = input.required<string>();
  public readonly icon = input<IconName | null>(null);
  public readonly excerpt = input<string | null>(null);
  public readonly hasMore = input<boolean>(true);
  public readonly live = input<boolean>(false);
  public readonly describedBy = input<string | null>(null);
  public readonly tooltip = input<string | null>(null);
  public readonly tooltipSide = input<OverlaySide>(OverlaySide.above);
  public readonly resizesRow = input<string>(String.empty);
  public readonly expanded = model<boolean>(false);

  public constructor() {
    const sizes = new ResizeObserver(() => this.measure());
    afterRenderEffect(() => {
      this.label();
      this.excerpt();
      this.icon();
      this.isOpen();
      this.opens();
      sizes.disconnect();
      for (const part of [this.host, this.end().nativeElement, this.labelText().nativeElement, this.excerptText()?.nativeElement])
        if (!Object.isUndefined(part))
          sizes.observe(part);
      this.measure();
    });
    inject(DestroyRef).onDestroy(() => sizes.disconnect());
    effect(() => {
      this.opens();
      untracked(() => this.keepFocus());
    });
  }

  protected toggle(): void {
    this.expanded.update(t => !t);
  }

  // Runs before the view changes, while the button or the words it's about to replace still have the focus.
  private keepFocus(): void {
    const toggle = this.toggleElement()?.nativeElement;
    if (!Object.isUndefined(toggle) && toggle.ownerDocument.activeElement === toggle)
      afterNextRender(() => this.toggleElement()?.nativeElement.focus({ preventScroll: true }), { injector: this.injector });
  }

  private measure(): void {
    const width = (element: HTMLElement): number => element.getBoundingClientRect().width;
    const title = this.labelText().nativeElement;
    const heading = title.parentElement as HTMLElement;
    const excerpt = this.excerptText()?.nativeElement;
    const gap = Number.parseFloat(getComputedStyle(heading).columnGap);
    const room = width(this.host);
    const ends = StepRowComponent.partsOf(this.end().nativeElement);
    const endNeed = ends.reduce((sum, t) => sum + width(t) + gap, this.arrow().nativeElement.offsetWidth + gap);
    const before = Object.isNull(this.icon()) ? 0 : width(title.previousElementSibling as HTMLElement) + gap;
    const floor = StepRowResources.titleFloor * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const isStacked = ends.length > 0 && before + floor + endNeed > room;
    const sizer = this.sizer()?.nativeElement;
    const words = before + (sizer ?? title).scrollWidth + (Object.isUndefined(excerpt) ? 0 : gap + excerpt.scrollWidth);
    this.hasEnd.set(ends.length > 0);
    this.isStacked.set(isStacked);
    if (Object.isUndefined(sizer))
      this.isCut.set(ends.length > 0 ? [title, excerpt].some(t => !Object.isUndefined(t) && t.scrollWidth > t.clientWidth) : words > room + 1);
    else
      this.isCut.set(words > room - StepRowResources.openSlack - (ends.length === 0 ? 0 : isStacked ? this.arrow().nativeElement.offsetWidth + gap : endNeed));
  }

  private static partsOf(element: HTMLElement): readonly HTMLElement[] {
    return [...element.children].filter(t => t instanceof HTMLElement)
      .flatMap(t => getComputedStyle(t).display === StepRowResources.contents ? StepRowComponent.partsOf(t) : [t]).filter(t => t.offsetWidth > 1);
  }
}
