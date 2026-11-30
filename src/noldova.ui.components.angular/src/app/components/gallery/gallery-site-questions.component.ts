/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";

import { GallerySize } from "../../enums/gallery-size.js";
import { SiteAction } from "../../models/site-action.js";
import { SiteQuestionComponent } from "../site-questions/site-question.component.js";
import { SiteQuestionsComponent } from "../site-questions/site-questions.component.js";
import { GalleryCellComponent } from "./gallery-cell.component.js";
import { GalleryResources } from "./gallery-resources.js";
import { GallerySpecimenComponent } from "./gallery-specimen.component.js";
import { GalleryStateDirective } from "./gallery-state.directive.js";

@Component({
  selector: "nol-gallery-site-questions",
  imports: [GalleryCellComponent, GallerySpecimenComponent, GalleryStateDirective, SiteQuestionComponent, SiteQuestionsComponent],
  templateUrl: "./gallery-site-questions.component.html",
  styleUrl: "./gallery-navigation.component.css"
})
export class GallerySiteQuestionsComponent {
  protected readonly text: typeof GalleryResources.text = GalleryResources.text;
  protected readonly sizes: typeof GallerySize = GallerySize;
  protected readonly questionRowPart: string = GalleryResources.questionRow;
  protected readonly questionsLink: SiteAction = new SiteAction(GalleryResources.text.siteQuestionsLink, GalleryResources.siteHref, "arrow_outward");
}
