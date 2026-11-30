/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";

import { GallerySize } from "../../enums/gallery-size.js";
import { SiteStripItemComponent } from "../site-strip/site-strip-item.component.js";
import { SiteStripComponent } from "../site-strip/site-strip.component.js";
import { GalleryCellComponent } from "./gallery-cell.component.js";
import { GalleryResources } from "./gallery-resources.js";
import { GallerySpecimenComponent } from "./gallery-specimen.component.js";

@Component({
  selector: "nol-gallery-site-strip",
  imports: [GalleryCellComponent, GallerySpecimenComponent, SiteStripComponent, SiteStripItemComponent],
  templateUrl: "./gallery-site-strip.component.html",
  styleUrl: "./gallery-navigation.component.css"
})
export class GallerySiteStripComponent {
  protected readonly text: typeof GalleryResources.text = GalleryResources.text;
  protected readonly sizes: typeof GallerySize = GallerySize;
  protected readonly mark: string = GalleryResources.siteSocialIcon;
}
