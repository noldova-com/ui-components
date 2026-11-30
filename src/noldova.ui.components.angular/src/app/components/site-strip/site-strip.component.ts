/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { Component, input } from "@angular/core";

@Component({
  selector: "nol-site-strip",
  templateUrl: "./site-strip.component.html",
  styleUrl: "./site-strip.component.css",
  host: {
    "class": "nol-site-strip"
  }
})
export class SiteStripComponent {
  public readonly title = input.required<string>();
  public readonly headingId = input.required<string>();
  public readonly note = input<string | null>(null);
}
