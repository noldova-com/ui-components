/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ColorChooserItemKind } from "../enums/color-chooser-item-kind.js";
import type { IconName } from "./icon-name.js";

export class ColorChooserItem {
  public readonly kind: ColorChooserItemKind;
  public readonly value: string | null;
  public readonly label: string;
  public readonly color: string | null;
  public readonly icon: IconName | null;

  public constructor(kind: ColorChooserItemKind, value: string | null, label: string, color: string | null = value, icon: IconName | null = null) {
    this.kind = kind;
    this.value = value;
    this.label = label;
    this.color = color;
    this.icon = icon;
  }
}
