/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class VirtualLightRowEnd {
  public readonly key: string;
  public readonly end: string | null;
  // Whether the row is light still, rather than full or gone since the last render.
  public readonly isLight: boolean;

  public constructor(key: string, end: string | null, isLight: boolean) {
    this.key = key;
    this.end = end;
    this.isLight = isLight;
  }
}
