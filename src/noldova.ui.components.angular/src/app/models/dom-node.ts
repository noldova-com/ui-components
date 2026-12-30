/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */
import "@noldova/context.core";

export class DomNode {
  public static focusedIn(element: Element): Element | null {
    const focused = element.ownerDocument.activeElement;
    return element.contains(focused) ? focused : null;
  }
}
