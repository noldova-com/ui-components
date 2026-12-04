/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type Signal, type WritableSignal, computed, input, linkedSignal } from "@angular/core";

import { SiteWordmarkSize } from "../../enums/site-wordmark-size.js";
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
    "[style.--nol-site-lockup-icon-ratio]": "iconRatio()"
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
  public readonly label = input<string | null>(null);
  public readonly wordmarkSize = input<SiteWordmarkSize>(SiteWordmarkSize.Small);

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
  // The drawn icon's width over its height, read once its file loads, for the lockup's widths; a square until then, and
  // again when the site passes another icon. The other mode's icon, hidden, has no box and leaves it as it is.
  protected readonly iconRatio: WritableSignal<number> = linkedSignal(() => {
    this.icon();
    return 1;
  });
  protected readonly hasDarkIcon: Signal<boolean> = computed(() => !Object.isNull(this.darkIcon()));
  protected readonly isLarge: Signal<boolean> = computed(() => this.wordmarkSize() === SiteWordmarkSize.Large);
  protected readonly accessibleName: Signal<string> = computed(() => {
    const label = this.label();
    return Object.isNull(label) || String.isNullOrWhitespace(label) ? SiteLockupResources.formatName(this.name()) : label;
  });

  protected measureIcon(event: Event): void {
    const image = event.target;
    if (!(image instanceof HTMLImageElement)) return;
    const box = image.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) this.iconRatio.set(box.width / box.height);
  }
}
