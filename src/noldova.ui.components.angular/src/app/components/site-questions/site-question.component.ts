/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { Component, inject, input } from "@angular/core";

import { SiteQuestionsTokens } from "./site-questions-tokens.js";

@Component({
  selector: "nol-site-question",
  templateUrl: "./site-question.component.html",
  styleUrl: "./site-question.component.css",
  host: {
    "class": "nol-site-question"
  }
})
export class SiteQuestionComponent {
  public readonly question = input<string | null>(null);

  // The name of the list it is in, shared with the other questions there; none outside a list.
  protected readonly group: string | null = inject(SiteQuestionsTokens.group, { optional: true });
}
