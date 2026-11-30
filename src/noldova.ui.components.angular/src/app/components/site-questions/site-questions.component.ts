/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { Component, input } from "@angular/core";

import type { SiteAction } from "../../models/site-action.js";
import { SiteQuestionsTokens } from "./site-questions-tokens.js";

@Component({
  selector: "nol-site-questions",
  templateUrl: "./site-questions.component.html",
  styleUrl: "./site-questions.component.css",
  host: {
    "class": "nol-site-questions"
  },
  providers: [{ provide: SiteQuestionsTokens.group, useFactory: () => SiteQuestionsTokens.nextGroup() }]
})
export class SiteQuestionsComponent {
  public readonly eyebrow = input<string | null>(null);
  public readonly title = input.required<string>();
  public readonly headingId = input.required<string>();
  public readonly copy = input<string | null>(null);
  public readonly link = input<SiteAction | null>(null);
}
