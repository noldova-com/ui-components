/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// An area's edges as plain numbers, which compare by value, as a DOMRect's getters don't.
export class ContentAreaEdges {
  public readonly left: number;
  public readonly top: number;
  public readonly width: number;
  public readonly height: number;

  public constructor(area: DOMRectReadOnly) {
    this.left = area.left;
    this.top = area.top;
    this.width = area.width;
    this.height = area.height;
  }
}
