/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { Component, ElementRef, inject, input, viewChild } from "@angular/core";

import { SiteQuestionsGroups } from "./site-questions-groups.js";
import { SiteQuestionsComponent } from "./site-questions.component.js";
import { SiteQuestionsResources } from "./site-questions.resources.js";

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

  private readonly list = inject(SiteQuestionsComponent, { optional: true });
  // The name of the list it is in, shared with the other questions there; none outside a list.
  protected readonly group: string | null = Object.isNull(this.list) ? null : SiteQuestionsGroups.nameOf(this.list);
  private readonly block = viewChild.required<ElementRef<HTMLDetailsElement>>("block");

  // Opening a question closes the list's other open one. The browsers that know a details' name do it themselves; the kit's older
  // supported ones, Chrome and Edge before 120, Safari before 17.2 and Firefox before 130, ignore the name, so the question does it there.
  protected closeOthers(): void {
    const opened = this.block().nativeElement;
    if (Object.isNull(this.group) || !opened.open)
      return;
    for (const other of opened.ownerDocument.querySelectorAll(SiteQuestionsResources.openInGroup(this.group)))
      if (other !== opened)
        other.removeAttribute(SiteQuestionsResources.openAttribute);
  }
}
