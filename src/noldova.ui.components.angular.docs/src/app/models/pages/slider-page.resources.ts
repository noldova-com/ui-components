/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DocsKey } from "../docs-key.js";

export class SliderPageResources {
  public static readonly title: string = "Slider";
  public static readonly componentName: string = "SliderComponent";
  public static readonly sliderBoundTitle: string = "A percentage in steps of 5, bound to its owner";
  public static readonly keys: readonly DocsKey[] = [
    new DocsKey("Arrow keys", "Move the value by one step: Arrow Right and Arrow Up up, Arrow Left and Arrow Down down."),
    new DocsKey("Page Up, Page Down", "Move the value by ten steps."),
    new DocsKey("Home, End", "Move the value to the minimum or the maximum.")
  ];
  public static readonly roles: readonly string[] = [
    "The thumb is a slider named by label and described by the elements describedBy names, with aria-valuemin, aria-valuemax, aria-valuenow and aria-valuetext, the value as shown.",
    "The value's text beside the track is hidden from screen readers, which hear the value text."
  ];
}
