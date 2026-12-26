/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

// A node that the layer's window was the first to touch has that window's classes, so the page's instanceof misses it: an icon a press meets there.
export class DomNode {
  public static isNode(target: EventTarget | null | undefined): target is Node {
    return !Object.isNullOrUndefined(target) && "nodeType" in target;
  }

  public static isElement(target: EventTarget | null | undefined): target is Element {
    return DomNode.isNode(target) && target.nodeType === Node.ELEMENT_NODE;
  }

  public static focusedIn(element: Element): Element | null {
    const focused = element.ownerDocument.activeElement;
    return element.contains(focused) ? focused : null;
  }
}
