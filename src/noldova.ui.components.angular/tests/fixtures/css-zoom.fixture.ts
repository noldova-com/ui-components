/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { onTestFinished } from "vitest";

export class CssZoomFixture {
  private static readonly PROPERTY: string = "currentCSSZoom";

  // Makes the browser one without `Element.currentCSSZoom`, as Chrome and Edge 112, Firefox 117 and Safari 16.5 are, until the test ends.
  public static withhold(): void {
    const property = Object.getOwnPropertyDescriptor(Element.prototype, CssZoomFixture.PROPERTY);
    if (property === undefined)
      throw new Error("The browser has no Element.currentCSSZoom to withhold.");
    Reflect.deleteProperty(Element.prototype, CssZoomFixture.PROPERTY);
    onTestFinished(() => void Object.defineProperty(Element.prototype, CssZoomFixture.PROPERTY, property));
  }
}
