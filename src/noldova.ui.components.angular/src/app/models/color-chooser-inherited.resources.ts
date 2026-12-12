/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class ColorChooserInheritedResources {
  public static readonly labelParameter: string = "label";
  public static readonly colorParameter: string = "color";

  public static formatColorInvalid(color: string): string {
    return `An inherited color is a standard swatch's name or a color as #RRGGBB, and "${color}" is neither.`;
  }
}
