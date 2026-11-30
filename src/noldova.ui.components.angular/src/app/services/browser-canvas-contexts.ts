/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ICanvasContexts } from "../interfaces/i-canvas-contexts.js";
import { BrowserCanvasContextsResources } from "./browser-canvas-contexts.resources.js";

export class BrowserCanvasContexts implements ICanvasContexts {
  public contextIn(document: Document): CanvasRenderingContext2D | null {
    return document.createElement(BrowserCanvasContextsResources.canvasTag).getContext(BrowserCanvasContextsResources.canvasContextKind);
  }
}
