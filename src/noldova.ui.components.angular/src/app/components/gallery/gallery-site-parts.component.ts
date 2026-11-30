/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";

import { GallerySiteCardsComponent } from "./gallery-site-cards.component.js";
import { GallerySiteClosingComponent } from "./gallery-site-closing.component.js";
import { GallerySiteHeroComponent } from "./gallery-site-hero.component.js";
import { GallerySiteSectionComponent } from "./gallery-site-section.component.js";

@Component({
  selector: "nol-gallery-site-parts",
  imports: [GallerySiteCardsComponent, GallerySiteClosingComponent, GallerySiteHeroComponent, GallerySiteSectionComponent],
  templateUrl: "./gallery-site-parts.component.html",
  styleUrl: "./gallery-navigation.component.css"
})
export class GallerySitePartsComponent {
}
