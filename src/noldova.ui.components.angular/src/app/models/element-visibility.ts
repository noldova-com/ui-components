/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

export class ElementVisibility {
  public static isDrawn(element: Element, isVisibilityAsked: boolean = false): boolean {
    return element.getClientRects().length > 0 && !ElementVisibility.isSkipped(element) && (!isVisibilityAsked || getComputedStyle(element).visibility === "visible");
  }

  private static isSkipped(element: Element): boolean {
    let child = element;
    for (let parent = ElementVisibility.parentOf(element); !Object.isNull(parent); child = parent, parent = ElementVisibility.parentOf(parent))
      if (getComputedStyle(parent).getPropertyValue("content-visibility") === "hidden" || ElementVisibility.isClosedContent(parent, child))
        return true;
    return false;
  }

  private static isClosedContent(parent: Element, child: Element): boolean {
    return parent instanceof HTMLDetailsElement && !parent.open && child !== parent.querySelector(":scope > summary");
  }

  private static parentOf(element: Element): Element | null {
    const parent = element.parentNode;
    return parent instanceof ShadowRoot ? parent.host : parent instanceof Element ? parent : null;
  }
}
