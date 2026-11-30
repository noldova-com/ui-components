/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualListResources } from "../components/virtual-list/virtual-list.resources.js";

// The element a virtual list keeps hidden in its view. The browser runs its connected callback each time the view goes into the document, within the
// task that put it there and before it paints, and the element tells the list by an event, so the list scrolls its view back to its place at once.
export class VirtualListReturn {
  // Defines the element once in the page, the first time a list asks for it.
  public static define(registry: CustomElementRegistry): void {
    if (!Object.isUndefined(registry.get(VirtualListResources.virtualListReturnTag)))
      return;
    registry.define(VirtualListResources.virtualListReturnTag, class extends HTMLElement {
      public connectedCallback(): void {
        this.dispatchEvent(new Event(VirtualListResources.virtualListReturnEvent));
      }
    });
  }
}
