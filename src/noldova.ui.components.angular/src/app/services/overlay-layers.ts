/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { OverlayRef } from "@angular/cdk/overlay";
import { type Observable, Subject } from "rxjs";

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
  private readonly movedValue: Subject<Element> = new Subject<Element>();
  private events: LayerEvents | null = null;

  public constructor(layer: IOverlayLayer, document: Document, timeSource: ITimeSource) {
    this.layer = layer;
    this.document = document;
    this.timeSource = timeSource;
  }

  // What has just moved into another document, whose window lays it out from now on.
  public get moved(): Observable<Element> {
    return this.movedValue;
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

  public tellMoved(moved: Element): void {
    this.movedValue.next(moved);
  }

  public open(pane: LayeredPane): void {
    this.panes.add(pane);
  }

  // What is left may not need the layer any more, or fit in it again. It waits until whatever closes with this pane has closed too.
  public close(pane: LayeredPane): void {
    this.panes.delete(pane);
    queueMicrotask(() => this.panes.forEach(t => this.settle(t)));
  }

  // A pane and all that opened from it stand in one document: in the layer when any of them is covered and it can show them all, or else in the page.
  public settle(pane: LayeredPane): void {
    const first = this.firstOf(pane);
    const chain = this.chainFrom(first);
    if ((first.isOpenedInLayer || chain.some(t => t.isCovered)) && chain.every(t => t.ask()))
      chain.forEach(t => t.enter());
    else
      chain.forEach(t => t.leave(true));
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

  private firstOf(pane: LayeredPane): LayeredPane {
    const around = [...this.panes].find(t => pane.opensFrom(t));
    return Object.isUndefined(around) ? pane : this.firstOf(around);
  }

  private chainFrom(pane: LayeredPane): readonly LayeredPane[] {
    return [pane, ...[...this.panes].filter(t => t.opensFrom(pane)).flatMap(t => this.chainFrom(t))];
  }

  private cornerIn(layer: Document): DOMRect {
    const root = [...this.panes].find(t => t.root?.ownerDocument === layer)?.root;
    return root?.getBoundingClientRect() ?? new DOMRect();
  }
}
