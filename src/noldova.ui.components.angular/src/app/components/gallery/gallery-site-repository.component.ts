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
import { SiteFact } from "../../models/site-fact.js";
import { SiteRepositoryComponent } from "../site-repository/site-repository.component.js";
import { GalleryCellComponent } from "./gallery-cell.component.js";
import { GalleryResources } from "./gallery-resources.js";
import { GallerySpecimenComponent } from "./gallery-specimen.component.js";
import { GalleryStateDirective } from "./gallery-state.directive.js";

@Component({
  selector: "nol-gallery-site-repository",
  imports: [GalleryCellComponent, GallerySpecimenComponent, GalleryStateDirective, SiteRepositoryComponent],
  templateUrl: "./gallery-site-repository.component.html",
  styleUrl: "./gallery-navigation.component.css"
})
export class GallerySiteRepositoryComponent {
  protected readonly text: typeof GalleryResources.text = GalleryResources.text;
  protected readonly sizes: typeof GallerySize = GallerySize;
  protected readonly mark: string = GalleryResources.siteSocialIcon;
  protected readonly repositoryLinkPart: string = GalleryResources.repositoryLink;
  protected readonly repositoryLink: SiteAction = new SiteAction(GalleryResources.text.siteRepositoryLink, GalleryResources.siteHref, "arrow_outward");
  protected readonly repositoryFacts: readonly SiteFact[] = [new SiteFact("code", GalleryResources.text.siteRepositoryFacts[0]), new SiteFact("desktop_windows", GalleryResources.text.siteRepositoryFacts[1])];
}
