/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IImageLoads } from "../interfaces/i-image-loads.js";

export class BrowserImageLoads implements IImageLoads {
  public isLoaded(image: HTMLImageElement): boolean {
    return image.complete;
  }

  public decodeAsync(image: HTMLImageElement): Promise<void> {
    return image.decode();
  }
}
