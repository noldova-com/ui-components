/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// How much larger than its own pixels the browser draws an element, by the CSS zoom on it and around it. An element's box counts the page's pixels, and
// its scroll position, client size and lengths its own. A browser without `currentCSSZoom` has no CSS zoom or gives the box in the element's own pixels.
export class ElementZoom {
  public static of(element: Element): number {
    return "currentCSSZoom" in element ? element.currentCSSZoom : 1;
  }
}
