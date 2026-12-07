/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, ElementRef, type OutputEmitterRef, type Signal, type WritableSignal, afterRenderEffect, computed, inject, input, linkedSignal, output, viewChild } from "@angular/core";

import { SiteWordmarkSize } from "../../enums/site-wordmark-size.js";
import type { IResizeObservers } from "../../interfaces/i-resize-observers.js";
import { ResizeTokens } from "../../models/resize-tokens.js";
import { SiteLockupResources } from "./site-lockup.resources.js";

@Component({
  selector: "nol-site-lockup",
  templateUrl: "./site-lockup.component.html",
  styleUrl: "./site-lockup.component.css",
  host: {
    "class": "nol-site-lockup",
    "[class.nol-site-lockup-with-icon]": "hasIcon()",
    "[class.nol-site-lockup-large]": "isLarge()",
    "[style.--nol-site-lockup-ratio]": "wordmarkRatio()",
    "[style.--nol-site-lockup-icon-ratio]": "drawnIconRatio()"
  }
})
export class SiteLockupComponent {
  public readonly wordmark = input.required<string>();
  public readonly wordmarkDark = input<string | null>(null);
  public readonly wordmarkRatio = input<number>(SiteLockupResources.wordmarkRatio);
  public readonly name = input<string | null>(null);
  public readonly href = input<string>(SiteLockupResources.homeHref);
  public readonly icon = input<string | null>(null);
  public readonly iconDark = input<string | null>(null);
  // The icon's width over its height, reserved before its file loads, as the wordmark's ratio is.
  public readonly iconRatio = input<number>(1);
  public readonly label = input<string | null>(null);
  public readonly wordmarkSize = input<SiteWordmarkSize>(SiteWordmarkSize.Small);
  // The shown icon's new proportions, once it is drawn at them, so a header measures again whether its parts fit.
  public readonly drawnIconRatioChange: OutputEmitterRef<number> = output<number>();

  // With a dark wordmark the two files are drawn as they are, each in its theme; with none the one file is a mask in the
  // title colour.
  protected readonly darkWordmark: Signal<string | null> = computed(() => {
    const dark = this.wordmarkDark();
    return String.isNullOrWhitespace(dark) ? null : dark;
  });
  protected readonly hasDarkWordmark: Signal<boolean> = computed(() => !Object.isNull(this.darkWordmark()));
  protected readonly mask: Signal<string | null> = computed(() => this.hasDarkWordmark() ? null : SiteLockupResources.formatMask(this.wordmark()));
  protected readonly shownName: Signal<string | null> = computed(() => {
    const name = this.name();
    return String.isNullOrWhitespace(name) ? null : name;
  });
  protected readonly reservedRatio: Signal<string> = computed(() => SiteLockupResources.formatRatio(this.wordmarkRatio()));
  protected readonly hasIcon: Signal<boolean> = computed(() => !String.isNullOrWhitespace(this.icon()));
  protected readonly darkIcon: Signal<string | null> = computed(() => {
    const dark = this.iconDark();
    return this.hasIcon() && !String.isNullOrWhitespace(dark) ? dark : null;
  });
  protected readonly reservedIconRatio: Signal<string> = computed(() => SiteLockupResources.formatRatio(this.iconRatio()));
  // The shown icon's width over its height, read from its drawn box whenever that changes size: when its file loads, when
  // the site passes another icon, and when the mode switches to the other icon. The hidden icon has no box and leaves it
  // as it is; the given ratio until an icon is drawn.
  protected readonly drawnIconRatio: WritableSignal<number> = linkedSignal(() => this.iconRatio());
  protected readonly hasDarkIcon: Signal<boolean> = computed(() => !Object.isNull(this.darkIcon()));
  protected readonly isLarge: Signal<boolean> = computed(() => this.wordmarkSize() === SiteWordmarkSize.Large);
  protected readonly accessibleName: Signal<string> = computed(() => {
    const label = this.label();
    return Object.isNull(label) || String.isNullOrWhitespace(label) ? SiteLockupResources.formatName(this.name()) : label;
  });
  private readonly lightImage: Signal<ElementRef<HTMLImageElement> | undefined> = viewChild<ElementRef<HTMLImageElement>>("lightImage");
  private readonly darkImage: Signal<ElementRef<HTMLImageElement> | undefined> = viewChild<ElementRef<HTMLImageElement>>("darkImage");
  private readonly observers: IResizeObservers = inject(ResizeTokens.observers);

  public constructor() {
    afterRenderEffect(onCleanup => {
      const observer = this.observers.create(entries => this.measureIcons(entries));
      for (const image of [this.lightImage(), this.darkImage()].filter(t => !Object.isUndefined(t)))
        observer.observe(image.nativeElement);
      onCleanup(() => observer.disconnect());
    });
  }

  private measureIcons(entries: readonly ResizeObserverEntry[]): void {
    for (const entry of entries.filter(t => t.contentRect.height > 0)) {
      this.drawnIconRatio.set(entry.contentRect.width / entry.contentRect.height);
      this.drawnIconRatioChange.emit(this.drawnIconRatio());
    }
  }
}
