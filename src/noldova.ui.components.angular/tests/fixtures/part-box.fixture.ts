/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class PartBox {
  public readonly top: number;
  public readonly left: number;
  public readonly width: number;
  public readonly height: number;

  public constructor(top: number, left: number, width: number, height: number) {
    this.top = top;
    this.left = left;
    this.width = width;
    this.height = height;
  }

  public static of(box: DOMRect): PartBox {
    return new PartBox(box.top, box.left, box.width, box.height);
  }
}
