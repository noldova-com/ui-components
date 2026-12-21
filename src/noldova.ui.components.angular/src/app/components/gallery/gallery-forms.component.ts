/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";

import { GalleryAddressBarComponent } from "./gallery-address-bar.component.js";
import { GalleryButtonComponent } from "./gallery-button.component.js";
import { GalleryCellComponent } from "./gallery-cell.component.js";
import { GalleryCheckboxComponent } from "./gallery-checkbox.component.js";
import { GalleryChipComponent } from "./gallery-chip.component.js";
import { GalleryChoicePillsComponent } from "./gallery-choice-pills.component.js";
import { GalleryChoiceRowComponent } from "./gallery-choice-row.component.js";
import { GalleryColorChooserComponent } from "./gallery-color-chooser.component.js";
import { GalleryConfigurationTableComponent } from "./gallery-configuration-table.component.js";
import { GalleryIconButtonComponent } from "./gallery-icon-button.component.js";
import { GalleryIconChooserComponent } from "./gallery-icon-chooser.component.js";
import { GalleryMeterComponent } from "./gallery-meter.component.js";
import { GalleryMotionComponent } from "./gallery-motion.component.js";
import { GalleryProgressComponent } from "./gallery-progress.component.js";
import { GalleryRadioComponent } from "./gallery-radio.component.js";
import { GalleryResources } from "./gallery-resources.js";
import { GallerySelectComponent } from "./gallery-select.component.js";
import { GallerySliderComponent } from "./gallery-slider.component.js";
import { GallerySpecimenComponent } from "./gallery-specimen.component.js";
import { GallerySpinnerComponent } from "./gallery-spinner.component.js";
import { GallerySplitButtonComponent } from "./gallery-split-button.component.js";
import { GallerySplitTextButtonComponent } from "./gallery-split-text-button.component.js";
import { GallerySwitchComponent } from "./gallery-switch.component.js";
import { GalleryTextFieldComponent } from "./gallery-text-field.component.js";

@Component({
  selector: "nol-gallery-forms",
  imports: [GalleryAddressBarComponent, GalleryButtonComponent, GalleryCellComponent, GalleryCheckboxComponent, GalleryChipComponent, GalleryChoicePillsComponent, GalleryChoiceRowComponent, GalleryColorChooserComponent,
    GalleryConfigurationTableComponent, GalleryIconButtonComponent, GalleryIconChooserComponent, GalleryMeterComponent, GalleryMotionComponent, GalleryProgressComponent, GalleryRadioComponent, GallerySelectComponent,
    GallerySliderComponent, GallerySpecimenComponent, GallerySpinnerComponent, GallerySplitButtonComponent, GallerySplitTextButtonComponent, GallerySwitchComponent, GalleryTextFieldComponent],
  templateUrl: "./gallery-forms.component.html",
  styleUrl: "./gallery-forms.component.css"
})
export class GalleryFormsComponent {
  protected readonly text: typeof GalleryResources.text = GalleryResources.text;
}
