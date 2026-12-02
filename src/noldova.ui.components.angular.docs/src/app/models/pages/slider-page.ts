/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { kitDocument } from "@docs-generated/documents/slider.js";
import { exampleFiles as sliderBoundFiles } from "@docs-generated/examples/slider-bound-example.js";

import { GallerySliderComponent } from "../../../../../noldova.ui.components.angular/src/app/components/gallery/gallery-slider.component.js";
import { SliderBoundExampleComponent } from "../../components/slider-bound-example/slider-bound-example.component.js";
import { DocsComponentPage } from "../docs-component-page.js";
import { DocsExample } from "../docs-example.js";
import { SliderPageResources } from "./slider-page.resources.js";

export class SliderPage {
  public static readonly content: DocsComponentPage = new DocsComponentPage(SliderPageResources.title, SliderPageResources.componentName, [
    new DocsExample(SliderPageResources.sliderBoundTitle, SliderBoundExampleComponent, sliderBoundFiles)
  ], GallerySliderComponent, kitDocument, SliderPageResources.keys, SliderPageResources.roles);
}
