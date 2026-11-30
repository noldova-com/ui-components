/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { BrowserCanvasContexts } from "../../../src/app/services/browser-canvas-contexts";

describe("BrowserCanvasContexts", () => {
  it("makes a 2D context on a canvas of the given document that stays out of the page", () => {
    const context = new BrowserCanvasContexts().contextIn(document);

    expect([context instanceof CanvasRenderingContext2D, context?.canvas.ownerDocument === document, context?.canvas.isConnected]).toEqual([true, true, false]);
  });
});
