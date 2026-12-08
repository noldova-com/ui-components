/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { CanvasMapResources } from "../components/canvas-map/canvas-map.resources.js";
import type { CanvasBox } from "./canvas-box.js";

export class CanvasMapMeasure {
  // The proportions the map draws the content in, its width over its height, each at least 1px.
  public static ratioOf(content: CanvasBox): number {
    return Math.max(content.width, 1) / Math.max(content.height, 1);
  }

  // The width the map wants for content of these proportions, in rem: 7rem high, or 14rem wide and less high for wider content.
  public static widthRemOf(ratio: number): number {
    return Math.min(CanvasMapResources.canvasMapWidestRem, CanvasMapResources.canvasMapHeightRem * ratio);
  }
}
