/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";

import { GallerySize } from "../../enums/gallery-size.js";
import { SiteSectionComponent } from "../site-section/site-section.component.js";
import { GalleryCellComponent } from "./gallery-cell.component.js";
import { GalleryResources } from "./gallery-resources.js";
import { GallerySpecimenComponent } from "./gallery-specimen.component.js";

@Component({
  selector: "nol-gallery-site-section",
  imports: [GalleryCellComponent, GallerySpecimenComponent, SiteSectionComponent],
  templateUrl: "./gallery-site-section.component.html",
  styleUrl: "./gallery-navigation.component.css"
})
export class GallerySiteSectionComponent {
  protected readonly text: typeof GalleryResources.text = GalleryResources.text;
  protected readonly sizes: typeof GallerySize = GallerySize;
}
