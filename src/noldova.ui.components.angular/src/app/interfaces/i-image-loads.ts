/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export interface IImageLoads {
  isLoaded(image: HTMLImageElement): boolean;
  decodeAsync(image: HTMLImageElement): Promise<void>;
}
