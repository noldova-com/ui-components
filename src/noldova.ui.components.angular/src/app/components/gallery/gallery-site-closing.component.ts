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
import { SiteClosingComponent } from "../site-closing/site-closing.component.js";
import { GalleryCellComponent } from "./gallery-cell.component.js";
import { GalleryResources } from "./gallery-resources.js";
import { GallerySpecimenComponent } from "./gallery-specimen.component.js";
import { GalleryStateDirective } from "./gallery-state.directive.js";

@Component({
  selector: "nol-gallery-site-closing",
  imports: [GalleryCellComponent, GallerySpecimenComponent, GalleryStateDirective, SiteClosingComponent],
  templateUrl: "./gallery-site-closing.component.html",
  styleUrl: "./gallery-navigation.component.css"
})
export class GallerySiteClosingComponent {
  protected readonly text: typeof GalleryResources.text = GalleryResources.text;
  protected readonly sizes: typeof GallerySize = GallerySize;
  protected readonly mark: string = GalleryResources.siteSocialIcon;
  protected readonly wordmark: string = GalleryResources.siteWordmark;
  protected readonly closingLinkPart: string = GalleryResources.closingLink;
  protected readonly closingAction: SiteAction = new SiteAction(GalleryResources.text.siteClosingAction, GalleryResources.siteHref, "download");
  protected readonly closingLink: SiteAction = new SiteAction(GalleryResources.text.siteClosingLink, GalleryResources.siteHref, "arrow_forward");
}
