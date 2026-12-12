/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import { ArgumentException } from "@noldova/context.exceptions";

import { ColorChoices } from "./color-choices.js";
import { ColorChooserInheritedResources } from "./color-chooser-inherited.resources.js";
import type { IconName } from "./icon-name.js";

export class ColorChooserInherited {
  public readonly label: string;
  public readonly color: string | null;
  public readonly icon: IconName | null;

  public constructor(label: string, color: string | null = null, icon: IconName | null = null) {
    ArgumentException.throwIfNullOrWhitespace(label, ColorChooserInheritedResources.labelParameter);
    if (!Object.isNull(color) && Object.isNull(ColorChoices.toCss(color)))
      throw new ArgumentException(ColorChooserInheritedResources.formatColorInvalid(color), ColorChooserInheritedResources.colorParameter);

    this.label = label;
    this.color = color;
    this.icon = icon;
  }
}
