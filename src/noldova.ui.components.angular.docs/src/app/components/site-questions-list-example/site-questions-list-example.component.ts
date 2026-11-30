/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { SiteAction, SiteQuestionComponent, SiteQuestionsComponent } from "@noldova/ui.components.angular/site";

@Component({
  selector: "nol-docs-site-questions-list-example",
  imports: [SiteQuestionComponent, SiteQuestionsComponent],
  templateUrl: "./site-questions-list-example.component.html"
})
export class SiteQuestionsListExampleComponent {
  protected readonly link: SiteAction = new SiteAction("Read the getting started guide", "/", "arrow_forward");
}
