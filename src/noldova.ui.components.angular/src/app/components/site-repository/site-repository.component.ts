/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { Component, type Signal, computed, input } from "@angular/core";

import type { SiteAction } from "../../models/site-action.js";
import type { SiteFact } from "../../models/site-fact.js";

@Component({
  selector: "nol-site-repository",
  templateUrl: "./site-repository.component.html",
  styleUrl: "./site-repository.component.css",
  host: {
    "class": "nol-site-repository"
  }
})
export class SiteRepositoryComponent {
  public readonly eyebrow = input<string | null>(null);
  public readonly title = input.required<string>();
  public readonly headingId = input.required<string>();
  public readonly copy = input<string | null>(null);
  public readonly link = input<SiteAction | null>(null);
  public readonly name = input.required<string>();
  public readonly badge = input<string | null>(null);
  public readonly mark = input<string | null>(null);
  public readonly markDark = input<string | null>(null);
  public readonly heading = input.required<string>();
  public readonly facts = input<readonly SiteFact[]>([]);

  // The mark dark mode draws in the mark's place, when the site gives one with a mark.
  protected readonly darkMark: Signal<string | null> = computed(() => {
    const dark = this.markDark();
    return !String.isNullOrWhitespace(this.mark()) && !String.isNullOrWhitespace(dark) ? dark : null;
  });
  protected readonly hasDarkMark: Signal<boolean> = computed(() => !Object.isNull(this.darkMark()));
}
