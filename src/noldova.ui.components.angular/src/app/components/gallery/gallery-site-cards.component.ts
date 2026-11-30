/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";

import { GallerySize } from "../../enums/gallery-size.js";
import { SiteCardGridComponent } from "../site-card/site-card-grid.component.js";
import { SiteCardComponent } from "../site-card/site-card.component.js";
import { SiteSectionComponent } from "../site-section/site-section.component.js";
import { GalleryCellComponent } from "./gallery-cell.component.js";
import { GalleryResources } from "./gallery-resources.js";
import { GallerySpecimenComponent } from "./gallery-specimen.component.js";

@Component({
  selector: "nol-gallery-site-cards",
  imports: [GalleryCellComponent, GallerySpecimenComponent, SiteCardComponent, SiteCardGridComponent, SiteSectionComponent],
  templateUrl: "./gallery-site-cards.component.html",
  styleUrl: "./gallery-navigation.component.css"
})
export class GallerySiteCardsComponent {
  protected readonly text: typeof GalleryResources.text = GalleryResources.text;
  protected readonly sizes: typeof GallerySize = GallerySize;
  protected readonly cards: readonly number[] = GalleryResources.text.siteCardTitles.map((_, i) => i);
}
