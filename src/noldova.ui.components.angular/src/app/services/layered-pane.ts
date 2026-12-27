/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { OverlayRef } from "@angular/cdk/overlay";

import "@noldova/context.core";

import type { IOverlayLayerHold } from "../interfaces/i-overlay-layer-hold.js";
import { DomNode } from "../models/dom-node.js";
import { ScrolledBox } from "../models/scrolled-box.js";
import type { LayerEvents } from "./layer-events.js";
import { LayeredPaneResources } from "./layered-pane.resources.js";
import type { OverlayLayers } from "./overlay-layers.js";

// One open pane that the app's layer may show. It moves with the CDK's wrapper around it, whose size the kit's styles count from.
export class LayeredPane {
  private readonly layers: OverlayLayers;
  private readonly overlay: OverlayRef;
  private readonly takesFocus: boolean;
  private readonly moved: () => void;
  private origin: Element | null = null;
  private placed: DOMRectReadOnly = new DOMRectReadOnly();
  private asked: IOverlayLayerHold | null = null;
  private hold: IOverlayLayerHold | null = null;
  private events: LayerEvents | null = null;
  private home: Element | null = null;

  public constructor(layers: OverlayLayers, overlay: OverlayRef, takesFocus: boolean, moved: () => void) {
    this.layers = layers;
    this.overlay = overlay;
    this.takesFocus = takesFocus;
    this.moved = moved;
  }

  public get root(): HTMLElement | null {
    return this.hold?.root ?? null;
  }

  public get isInLayer(): boolean {
    return !Object.isNull(this.hold);
  }

  public get isCovered(): boolean {
    const { left, top, right, bottom } = this.placed;
    return this.layers.layer.areas().some(t => t.left < right && t.right > left && t.top < bottom && t.bottom > top);
  }

  public get isOpenedInLayer(): boolean {
    return !Object.isNull(this.origin) && !this.layers.isInPage(this.origin);
  }

  public open(origin: Element): void {
    this.origin = origin;
    this.layers.open(this);
  }

  public opensFrom(pane: LayeredPane): boolean {
    return pane !== this && pane.overlay.overlayElement.contains(this.origin);
  }

  public place(place: DOMRectReadOnly): void {
    this.placed = place;
    this.hold?.move(place);
    this.layers.settle(this);
  }

  public close(): void {
    this.leave(false);
    this.origin = null;
    this.layers.close(this);
  }

  // Its place in the layer, which enter takes and leave gives back; false when the layer can't show it.
  public ask(): boolean {
    if (this.isInLayer)
      return true;
    this.asked = this.layers.layer.show(this.placed, this.takesFocus);
    return !Object.isNull(this.asked);
  }

  public enter(): void {
    const hold = this.asked;
    if (Object.isNull(hold))
      return;
    this.asked = null;
    const host = this.overlay.hostElement;
    this.hold = hold;
    this.home = host.parentElement;
    const events = this.layers.enter(hold.root);
    this.events = events;
    host.style.position = LayeredPaneResources.inLayerPosition;
    // In the top layer it would stand against the layer's own window, not its root.
    host.removeAttribute(LayeredPaneResources.popoverAttribute);
    this.carry(host, hold.root, events);
    this.moved();
  }

  public leave(isOpen: boolean): void {
    this.asked?.close();
    this.asked = null;
    const hold = this.hold;
    const events = this.events;
    if (Object.isNull(hold) || Object.isNull(events))
      return;
    this.hold = null;
    this.events = null;
    const host: HTMLElement | null = this.overlay.hostElement;
    if (!Object.isNull(host) && !Object.isNull(this.home)) {
      host.style.position = String.empty;
      if (this.overlay.getConfig().usePopover === true)
        host.setAttribute(LayeredPaneResources.popoverAttribute, LayeredPaneResources.manualPopover);
      this.carry(host, this.home, events);
      if (isOpen)
        this.moved();
    }
    hold.close();
    this.layers.leave(events);
  }

  // Moving an element takes its focus away and scrolls it back to its start.
  private carry(host: HTMLElement, to: Element, events: LayerEvents): void {
    const focused = DomNode.focusedIn(host);
    const scrolled = [...host.querySelectorAll(LayeredPaneResources.everyElementSelector)]
      .filter(t => t.scrollTop !== 0 || t.scrollLeft !== 0)
      .map(t => new ScrolledBox(t));
    events.move(() => to.append(host));
    this.layers.tellMoved(host);
    if (host.hasAttribute(LayeredPaneResources.popoverAttribute) && this.overlay.hasAttached())
      host.showPopover();
    scrolled.forEach(t => t.restore());
    if (focused instanceof HTMLElement)
      focused.focus({ preventScroll: true });
  }
}
