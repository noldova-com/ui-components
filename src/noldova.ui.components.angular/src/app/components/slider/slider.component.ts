/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, DestroyRef, ElementRef, LOCALE_ID, type Signal, type WritableSignal, computed, inject, input, model, output, signal } from "@angular/core";
import type { FormValueControl } from "@angular/forms/signals";

import "@noldova/context.core";

import { DomResources } from "../../../dom-resources.js";
import { Resources } from "../../../resources.js";
import { PointerDrag } from "../../services/pointer-drag.js";
import { SliderResources } from "./slider.resources.js";

@Component({
  selector: "nol-slider",
  templateUrl: "./slider.component.html",
  styleUrl: "./slider.component.css",
  host: {
    "class": "nol-slider",
    "[class.nol-slider-disabled]": "disabled()",
    "[class.nol-slider-pressed]": "isPressed()",
    "[style.--nol-slider-fraction]": "fraction()",
    "(focusout)": "leave($event)"
  }
})
export class SliderComponent implements FormValueControl<number> {
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly locale: string = inject(LOCALE_ID);
  private drag: PointerDrag | null = null;

  public readonly value = model<number>(0);
  public readonly label = input.required<string>();
  public readonly min = input<number | undefined>(undefined);
  public readonly max = input<number | undefined>(undefined);
  public readonly step = input<number>(1);
  public readonly disabled = input<boolean>(false);
  public readonly format = input<((value: number) => string) | null>(null);
  public readonly touch = output<void>();

  protected readonly domResources: typeof DomResources = DomResources;
  protected readonly isPressed: WritableSignal<boolean> = signal(false);
  protected readonly lowest: Signal<number> = computed(() => this.min() ?? SliderResources.sliderMinimum);
  protected readonly highest: Signal<number> = computed(() => {
    const min = this.lowest();
    const step = this.validStep();
    return this.round(min + Math.max(Math.floor(((this.max() ?? SliderResources.sliderMaximum) - min) / step), 0) * step);
  });
  protected readonly shown: Signal<number> = computed(() => this.snap(this.value()));
  protected readonly fraction: Signal<number> = computed(() => {
    const range = this.highest() - this.lowest();
    return range <= 0 ? 0 : (this.shown() - this.lowest()) / range;
  });
  protected readonly text: Signal<string> = computed(() => this.write(this.shown()));
  protected readonly lowestText: Signal<string> = computed(() => this.write(this.lowest()));
  protected readonly highestText: Signal<string> = computed(() => this.write(this.highest()));

  private readonly validStep: Signal<number> = computed(() => {
    const step = this.step();
    return Number.isFinite(step) && step > 0 ? step : 1;
  });
  private readonly decimals: Signal<number> = computed(() => Math.max(SliderComponent.countDecimals(this.validStep()), SliderComponent.countDecimals(this.lowest())));
  private readonly numbers: Signal<Intl.NumberFormat> = computed(() => new Intl.NumberFormat(this.locale, { maximumFractionDigits: this.decimals() }));

  public constructor() {
    inject(DestroyRef).onDestroy(() => this.endDrag());
  }

  protected move(event: KeyboardEvent): void {
    const steps = SliderResources.sliderKeys.get(event.key);
    if (Object.isUndefined(steps))
      return;
    event.preventDefault();
    if (this.disabled())
      return;
    this.choose(this.shown() + steps * this.validStep());
  }

  protected press(event: PointerEvent, track: HTMLElement, thumb: HTMLElement): void {
    if (event.button !== Resources.primaryButton || this.disabled())
      return;
    event.preventDefault();
    thumb.focus();
    this.endDrag();
    const follow = (moved: PointerEvent): void => this.follow(moved, track);
    follow(event);
    this.drag = new PointerDrag(track, event, follow, () => this.endDrag(), () => this.endDrag());
    this.drag.start();
    this.isPressed.set(true);
  }

  protected leave(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (!(next instanceof Node) || !this.host.nativeElement.contains(next))
      this.touch.emit();
  }

  private follow(event: PointerEvent, track: HTMLElement): void {
    const box = track.getBoundingClientRect();
    const share = Math.min(Math.max((event.clientX - box.left) / Math.max(box.width, 1), 0), 1);
    this.choose(this.lowest() + share * (this.highest() - this.lowest()));
  }

  private choose(value: number): void {
    const next = this.snap(value);
    if (next !== this.value())
      this.value.set(next);
  }

  private snap(value: number): number {
    const min = this.lowest();
    if (Number.isNaN(value))
      return min;
    const step = this.validStep();
    const steps = Math.round((Math.min(Math.max(value, min), this.highest()) - min) / step);
    return Math.min(this.round(min + steps * step), this.highest());
  }

  private round(value: number): number {
    return Number(value.toFixed(this.decimals()));
  }

  private write(value: number): string {
    return this.format()?.(value) ?? this.numbers().format(value);
  }

  private endDrag(): void {
    this.drag?.stop();
    this.drag = null;
    this.isPressed.set(false);
  }

  private static countDecimals(value: number): number {
    const text = String(value);
    const point = text.indexOf(".");
    return point < 0 ? 0 : text.length - point - 1;
  }
}
