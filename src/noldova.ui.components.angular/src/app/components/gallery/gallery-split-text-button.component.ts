/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";

import { MenuItemComponent } from "../menu/menu-item.component.js";
import { MenuComponent } from "../menu/menu.component.js";
import { SplitTextButtonComponent } from "../split-text-button/split-text-button.component.js";
import { GalleryCellComponent } from "./gallery-cell.component.js";
import { GalleryResources } from "./gallery-resources.js";
import { GallerySpecimenComponent } from "./gallery-specimen.component.js";
import { GalleryStateDirective } from "./gallery-state.directive.js";

@Component({
  selector: "nol-gallery-split-text-button",
  imports: [GalleryCellComponent, GallerySpecimenComponent, GalleryStateDirective, MenuComponent, MenuItemComponent, SplitTextButtonComponent],
  templateUrl: "./gallery-split-text-button.component.html",
  styleUrl: "./gallery-forms.component.css"
})
export class GallerySplitTextButtonComponent {
  protected readonly text: typeof GalleryResources.text = GalleryResources.text;
}
