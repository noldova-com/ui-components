/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { OverlayRef } from "@angular/cdk/overlay";

import "@noldova/context.core";

import type { IOverlayLayer } from "../interfaces/i-overlay-layer.js";
import type { ITimeSource } from "../interfaces/i-time-source.js";
import { LayerEvents } from "./layer-events.js";
import { LayeredPane } from "./layered-pane.js";

export class OverlayLayers {
  public readonly layer: IOverlayLayer;
  private readonly document: Document;
  private readonly timeSource: ITimeSource;
  private readonly panes: Set<LayeredPane> = new Set();
  private events: LayerEvents | null = null;

  public constructor(layer: IOverlayLayer, document: Document, timeSource: ITimeSource) {
    this.layer = layer;
    this.document = document;
    this.timeSource = timeSource;
  }

  public paneOf(overlay: OverlayRef, takesFocus: boolean, moved: () => void): LayeredPane {
    return new LayeredPane(this, overlay, takesFocus, moved);
  }

  public isInPage(element: Element): boolean {
    return element.ownerDocument === this.document;
  }

  // The element's box in the window, wherever the element is.
  public boxOf(element: Element): DOMRect {
    const box = element.getBoundingClientRect();
    if (this.isInPage(element))
      return box;
    const corner = this.cornerIn(element.ownerDocument);
    return new DOMRect(box.left - corner.left, box.top - corner.top, box.width, box.height);
  }

  public open(pane: LayeredPane): void {
    this.panes.add(pane);
  }

  public close(pane: LayeredPane): void {
    this.panes.delete(pane);
  }

  public isAroundLayered(pane: LayeredPane): boolean {
    return [...this.panes].some(t => t.isInLayer && t.opensFrom(pane));
  }

  public bringAround(pane: LayeredPane): void {
    for (const around of this.panes)
      if (pane.opensFrom(around))
        around.bring();
  }

  public enter(root: HTMLElement): LayerEvents {
    if (!Object.isNull(this.events))
      return this.events;
    const layer = root.ownerDocument;
    this.events = new LayerEvents(layer, this.document, () => this.cornerIn(layer), this.timeSource);
    this.events.start();
    return this.events;
  }

  public leave(events: LayerEvents): void {
    if ([...this.panes].some(t => t.isInLayer))
      return;
    events.stop();
    this.events = null;
  }

  private cornerIn(layer: Document): DOMRect {
    const root = [...this.panes].find(t => t.root?.ownerDocument === layer)?.root;
    return root?.getBoundingClientRect() ?? new DOMRect();
  }
}
