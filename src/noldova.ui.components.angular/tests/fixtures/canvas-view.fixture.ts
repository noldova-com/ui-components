/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DomFixture } from "./dom.fixture";

export class CanvasViewFixture {
  public static transformOf(canvas: HTMLElement): string {
    return DomFixture.one(canvas, ".nol-canvas-plane").style.transform;
  }

  public static overlaps(a: DOMRectReadOnly, b: DOMRectReadOnly): boolean {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }
}
