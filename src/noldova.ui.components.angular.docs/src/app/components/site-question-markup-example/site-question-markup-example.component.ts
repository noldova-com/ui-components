/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { SiteQuestionComponent, SiteQuestionsComponent } from "@noldova/ui.components.angular/site";

@Component({
  selector: "nol-docs-site-question-markup-example",
  imports: [SiteQuestionComponent, SiteQuestionsComponent],
  templateUrl: "./site-question-markup-example.component.html"
})
export class SiteQuestionMarkupExampleComponent {
}
