/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";

import { GallerySize } from "../../enums/gallery-size.js";
import { SliderComponent } from "../slider/slider.component.js";
import { GalleryCellComponent } from "./gallery-cell.component.js";
import { GalleryResources } from "./gallery-resources.js";
import { GallerySpecimenComponent } from "./gallery-specimen.component.js";
import { GalleryStateDirective } from "./gallery-state.directive.js";

@Component({
  selector: "nol-gallery-slider",
  imports: [SliderComponent, GalleryCellComponent, GallerySpecimenComponent, GalleryStateDirective],
  templateUrl: "./gallery-slider.component.html",
  styleUrl: "./gallery-forms.component.css"
})
export class GallerySliderComponent {
  protected readonly text: typeof GalleryResources.text = GalleryResources.text;
  protected readonly sizes: typeof GallerySize = GallerySize;
  protected readonly thumb: string = GalleryResources.sliderThumb;
  protected readonly opacity: WritableSignal<number> = signal(GalleryResources.text.sliderInitial);
  protected readonly percent = (value: number): string => GalleryResources.formatPercent(value);
}
