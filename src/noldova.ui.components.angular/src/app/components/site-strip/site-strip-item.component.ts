/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { Component, type Signal, computed, input } from "@angular/core";

import type { SiteMark } from "../../models/site-mark.js";

@Component({
  selector: "nol-site-strip-item",
  templateUrl: "./site-strip-item.component.html",
  styleUrl: "./site-strip-item.component.css",
  host: {
    "class": "nol-site-strip-item",
    "role": "listitem"
  }
})
export class SiteStripItemComponent {
  public readonly name = input.required<string>();
  public readonly mask = input<string | null>(null);
  public readonly mark = input<SiteMark | null>(null);

  // The mask's file as the image the name's color shows through; null without a mask.
  protected readonly maskImage: Signal<string | null> = computed(() => {
    const mask = this.mask();
    return String.isNullOrWhitespace(mask) ? null : `url("${mask}")`;
  });
}
