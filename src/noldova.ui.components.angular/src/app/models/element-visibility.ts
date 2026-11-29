/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class ElementVisibility {
  public static isDrawn(element: Element, isVisibilityAsked: boolean = false): boolean {
    return element.getClientRects().length > 0 && (!isVisibilityAsked || getComputedStyle(element).visibility === "visible");
  }
}
