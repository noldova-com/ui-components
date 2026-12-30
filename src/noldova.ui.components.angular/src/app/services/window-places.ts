/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { DomType } from "../models/dom-type.js";
import type { OverlayLayers } from "./overlay-layers.js";

// Where things stand in the window, whether the page holds them or the app's layer does.
export class WindowPlaces {
  // How long the other window may take to tell that the pointer has come to it.
  public static readonly handoverTime: number = 100;

  private readonly layers: OverlayLayers | null;

  public constructor(layers: OverlayLayers | null) {
    this.layers = layers;
  }

  public boxOf(element: Element): DOMRect {
    return Object.isNull(this.layers) ? element.getBoundingClientRect() : this.layers.boxOf(element);
  }

  // Of an event an element hears itself. One the layer told the page of already has the window's place.
  public pointOf(event: MouseEvent): DOMPoint {
    const at = event.currentTarget;
    const corner = Object.isNull(this.layers) || !DomType.is(at, Element) ? new DOMPoint() : this.layers.cornerOf(at);
    return new DOMPoint(event.clientX - corner.x, event.clientY - corner.y);
  }

  // The pointer went from one element straight to the other's window, which the browser tells as if it had left for nowhere.
  public static crosses(event: PointerEvent, first: Element, second: Element): boolean {
    return Object.isNull(event.relatedTarget) && first.ownerDocument !== second.ownerDocument;
  }
}
