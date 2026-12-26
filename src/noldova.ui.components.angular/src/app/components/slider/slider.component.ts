/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, DestroyRef, ElementRef, LOCALE_ID, type Signal, type WritableSignal, computed, effect, inject, input, model, output, signal } from "@angular/core";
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
    "(focusout)": "leave()"
  }
})
export class SliderComponent implements FormValueControl<number> {
  private readonly locale: string = inject(LOCALE_ID);
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private drag: PointerDrag | null = null;

  public readonly value = model<number>(0);
  public readonly label = input.required<string>();
  public readonly describedBy = input<string | null>(null);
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
    const max = this.max() ?? SliderResources.sliderMaximum;
    const step = this.validStep();
    const steps = Math.max(Math.floor((max - min) / step), 0);
    // A decimal step can divide the range to just under a whole number, as 0.3 / 0.1 does, so the step after the last whole one counts when it still
    // ends within the range.
    const next = this.round(min + (steps + 1) * step);
    return next <= max ? next : this.round(min + steps * step);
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
    effect(() => {
      if (this.disabled())
        this.endDrag();
    });
    inject(DestroyRef).onDestroy(() => this.endDrag());
  }

  protected move(event: KeyboardEvent): void {
    const key = this.isRightToLeft() ? SliderResources.sliderMirroredKeys.get(event.key) ?? event.key : event.key;
    const steps = SliderResources.sliderKeys.get(key);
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
    if (this.disabled())
      return;
    this.endDrag();
    const follow = (moved: PointerEvent): void => this.follow(moved, track);
    const end = (): void => this.endDrag();
    this.drag = new PointerDrag(track, event, follow, end, end);
    this.drag.start();
    this.isPressed.set(true);
    // An app can disable the slider when it gets the first value, so the drag that ends is already there.
    follow(event);
  }

  // The thumb is the slider's only focusable element, so any focus leaving it leaves the slider.
  protected leave(): void {
    this.touch.emit();
  }

  private follow(event: PointerEvent, track: HTMLElement): void {
    if (this.disabled())
      return;
    const box = track.getBoundingClientRect();
    const fromStart = this.isRightToLeft() ? box.right - event.clientX : event.clientX - box.left;
    const share = Math.min(Math.max(fromStart / Math.max(box.width, 1), 0), 1);
    this.choose(this.lowest() + share * (this.highest() - this.lowest()));
  }

  private isRightToLeft(): boolean {
    return this.host.matches(DomResources.rightToLeftSelector);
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

  // A small number is written with an exponent, as 1e-7 is, which moves its point.
  private static countDecimals(value: number): number {
    const text = String(value);
    const mark = text.indexOf("e");
    const digits = mark < 0 ? text : text.slice(0, mark);
    const point = digits.indexOf(".");
    const written = point < 0 ? 0 : digits.length - point - 1;
    return Math.min(Math.max(mark < 0 ? written : written - Number(text.slice(mark + 1)), 0), SliderResources.sliderMostDecimals);
  }
}
