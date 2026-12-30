/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { OverlayRef } from "@angular/cdk/overlay";
import { type Injector, effect, untracked } from "@angular/core";

import "@noldova/context.core";

import type { OverlayLayerUse } from "../enums/overlay-layer-use.js";
import type { IOverlayLayer } from "../interfaces/i-overlay-layer.js";
import type { ITimeSource } from "../interfaces/i-time-source.js";
import { DomType } from "../models/dom-type.js";
import { LayerDescriptions } from "./layer-descriptions.js";
import { LayerEvents } from "./layer-events.js";
import type { LayerMoves } from "./layer-moves.js";
import { LayeredPane } from "./layered-pane.js";

export class OverlayLayers {
  public readonly layer: IOverlayLayer;
  private readonly document: Document;
  private readonly timeSource: ITimeSource;
  private readonly moves: LayerMoves;
  private readonly panes: Set<LayeredPane> = new Set();
  private events: LayerEvents | null = null;
  private descriptions: LayerDescriptions | null = null;

  public constructor(layer: IOverlayLayer, document: Document, timeSource: ITimeSource, moves: LayerMoves) {
    this.layer = layer;
    this.document = document;
    this.timeSource = timeSource;
    this.moves = moves;
  }

  public paneOf(overlay: OverlayRef, layerUse: OverlayLayerUse, moved: () => void): LayeredPane {
    return new LayeredPane(this, overlay, layerUse, moved);
  }

  // Tells each time other parts of the window are covered, until the returned function is called.
  public followAreas(injector: Injector, changed: () => void): () => void {
    let seen = untracked(this.layer.areas);
    const areas = untracked(() => effect(() => {
      const covered = this.layer.areas();
      if (covered !== seen)
        untracked(changed);
      seen = covered;
    }, { injector }));
    return () => areas.destroy();
  }

  // The element the person works in: one in the layer when a pane there took the focus, or else the page's.
  public focused(): Element | null {
    const layer = [...this.panes].find(t => t.isInLayer)?.root?.ownerDocument;
    const inLayer = layer?.activeElement;
    return DomType.is(inLayer, Element) && inLayer !== layer?.body ? inLayer : this.document.activeElement;
  }

  public isInPage(element: Element): boolean {
    return element.ownerDocument === this.document;
  }

  // The element's box in the window, wherever the element is.
  public boxOf(element: Element): DOMRect {
    const box = element.getBoundingClientRect();
    const corner = this.cornerOf(element);
    return new DOMRect(box.left - corner.x, box.top - corner.y, box.width, box.height);
  }

  // Where the window starts, as the element's own document counts.
  public cornerOf(element: Element): DOMPoint {
    if (this.isInPage(element))
      return new DOMPoint();
    const { left, top } = this.cornerIn(element.ownerDocument);
    return new DOMPoint(left, top);
  }

  public tellMoved(moved: Element): void {
    this.moves.tell(moved);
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
    const chain = this.inOrder(this.chainFrom(first));
    if ((first.isOpenedInLayer || chain.some(t => t.isCovered)) && chain.every(t => t.ask()))
      chain.forEach(t => t.enter());
    else
      chain.forEach(t => t.leave(true));
  }

  // Asks the layer again for a pane that changed what it needs, and for all that opened after it, so they stay above it.
  public reopen(pane: LayeredPane): void {
    const chain = this.inOrder(this.chainFrom(this.firstOf(pane)));
    chain.slice(chain.indexOf(pane)).forEach(t => t.leave(true));
    this.settle(pane);
  }

  // The panes in the page that opened after this one.
  public above(pane: LayeredPane): readonly LayeredPane[] {
    const all = [...this.panes];
    return all.slice(all.indexOf(pane) + 1).filter(t => !t.isInLayer);
  }

  public enter(root: HTMLElement): LayerEvents {
    if (!Object.isNull(this.events))
      return this.events;
    const layer = root.ownerDocument;
    this.events = new LayerEvents(layer, this.document, () => this.cornerIn(layer), this.timeSource);
    this.events.start();
    this.descriptions = new LayerDescriptions(layer, this.document);
    this.descriptions.start();
    return this.events;
  }

  public leave(events: LayerEvents): void {
    if ([...this.panes].some(t => t.isInLayer))
      return;
    events.stop();
    this.events = null;
    this.descriptions?.stop();
    this.descriptions = null;
  }

  private firstOf(pane: LayeredPane): LayeredPane {
    const around = [...this.panes].find(t => pane.opensFrom(t));
    return Object.isUndefined(around) ? pane : this.firstOf(around);
  }

  private chainFrom(pane: LayeredPane): readonly LayeredPane[] {
    return [pane, ...[...this.panes].filter(t => t.opensFrom(pane)).flatMap(t => this.chainFrom(t))];
  }

  private inOrder(chain: readonly LayeredPane[]): readonly LayeredPane[] {
    return [...this.panes].filter(t => chain.includes(t));
  }

  private cornerIn(layer: Document): DOMRect {
    const root = [...this.panes].find(t => t.root?.ownerDocument === layer)?.root;
    return root?.getBoundingClientRect() ?? new DOMRect();
  }
}
