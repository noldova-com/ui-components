/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

// A mark drawn as two images, one for each mode, at a height in rem and in the files' own proportions.
export class SiteMark {
  public readonly light: string;
  public readonly dark: string;
  public readonly width: number;
  public readonly height: number;
  public readonly size: number;

  public constructor(light: string, dark: string, width: number, height: number, size: number = 1.5) {
    this.light = light;
    this.dark = dark;
    this.width = width;
    this.height = height;
    this.size = size;
  }
}
