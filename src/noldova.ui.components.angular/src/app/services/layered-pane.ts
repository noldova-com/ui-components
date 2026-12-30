/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { OverlayRef } from "@angular/cdk/overlay";

import "@noldova/context.core";

import { OverlayLayerUse } from "../enums/overlay-layer-use.js";
import type { IOverlayLayerHold } from "../interfaces/i-overlay-layer-hold.js";
import { DomNode } from "../models/dom-node.js";
import { DomType } from "../models/dom-type.js";
import { ScrolledBox } from "../models/scrolled-box.js";
import type { LayerEvents } from "./layer-events.js";
import { LayeredPaneResources } from "./layered-pane.resources.js";
import type { OverlayLayers } from "./overlay-layers.js";

// One open pane that the app's layer may show. It moves with the CDK's wrapper around it, whose size the kit's styles count from.
export class LayeredPane {
  private readonly layers: OverlayLayers;
  private readonly overlay: OverlayRef;
  private readonly moved: () => void;
  private readonly layerUse: OverlayLayerUse;
  private isWorkedIn: boolean = false;
  private origin: Element | null = null;
  private placed: DOMRectReadOnly = new DOMRectReadOnly();
  private openedFrom: DOMRectReadOnly | null = null;
  private asked: IOverlayLayerHold | null = null;
  private hold: IOverlayLayerHold | null = null;
  private events: LayerEvents | null = null;
  private home: Element | null = null;

  public constructor(layers: OverlayLayers, overlay: OverlayRef, layerUse: OverlayLayerUse, moved: () => void) {
    this.layers = layers;
    this.overlay = overlay;
    this.layerUse = layerUse;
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
    return this.origin?.isConnected === true && !this.layers.isInPage(this.origin);
  }

  public open(origin: Element | null): void {
    this.origin = origin;
    // One that follows another origin while the person works in it goes on with the focus.
    this.isWorkedIn = !Object.isNull(DomNode.focusedIn(this.overlay.overlayElement));
    this.layers.open(this);
  }

  public opensFrom(pane: LayeredPane): boolean {
    return pane !== this && pane.overlay.overlayElement.contains(this.origin);
  }

  public place(place: DOMRectReadOnly, from: DOMRectReadOnly | null): void {
    this.placed = place;
    this.openedFrom = from;
    this.hold?.move(place, from);
    this.layers.settle(this);
  }

  // A pane the person now works in, which kept the focus in the page until then. It keeps it again the next time it opens.
  public takeFocus(): void {
    if (this.takesFocus)
      return;
    this.isWorkedIn = true;
    if (this.isInLayer)
      this.layers.reopen(this);
  }

  public close(): void {
    this.leave(false);
    this.origin = null;
    this.layers.close(this);
  }

  // Its place in the layer, which enter takes and leave gives back; false when the layer can't show it, or must not.
  public ask(): boolean {
    if (this.isInLayer)
      return true;
    if (this.layerUse === OverlayLayerUse.Never)
      return false;
    this.asked = this.layers.layer.show(this.placed, this.takesFocus, this.openedFrom);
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
    this.carry(host, hold.root, null, events);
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
      const above = this.layers.above(this);
      const home = this.home;
      this.carry(host, home, above.map(t => t.lowest).find(t => t.parentElement === home) ?? null, events);
      if (isOpen) {
        above.forEach(t => t.raise());
        this.moved();
      }
    }
    hold.close();
    this.layers.leave(events);
  }

  private get takesFocus(): boolean {
    return this.layerUse === OverlayLayerUse.TakingFocus || this.isWorkedIn;
  }

  // Without popovers the CDK keeps the dimmed ground beside the pane, not in it.
  private get lowest(): HTMLElement {
    const ground = this.overlay.backdropElement;
    return Object.isNull(ground) || this.overlay.hostElement.contains(ground) ? this.overlay.hostElement : ground;
  }

  // Over what has just come back to the page below it. It stays where it is in the document, so a web page in it doesn't load again.
  private raise(): void {
    const host = this.overlay.hostElement;
    if (!host.matches(LayeredPaneResources.openPopoverSelector))
      return;
    host.hidePopover();
    host.showPopover();
  }

  // Moving an element takes its focus away and scrolls it back to its start.
  private carry(host: HTMLElement, to: Element, before: Element | null, events: LayerEvents): void {
    const focused = DomNode.focusedIn(host);
    const scrolled = [...host.querySelectorAll(LayeredPaneResources.everyElementSelector)]
      .filter(t => t.scrollTop !== 0 || t.scrollLeft !== 0)
      .map(t => new ScrolledBox(t));
    const ground = this.overlay.backdropElement;
    // As large as the root, as the pane's wrapper is; by the CDK's styles it would fill the layer's own window.
    if (!Object.isNull(ground))
      ground.style.position = this.isInLayer ? LayeredPaneResources.inLayerPosition : String.empty;
    const parts = new Set([this.lowest, host]);
    events.move(() => parts.forEach(t => to.insertBefore(t, before)));
    this.layers.tellMoved(host);
    if (host.hasAttribute(LayeredPaneResources.popoverAttribute) && this.overlay.hasAttached())
      host.showPopover();
    scrolled.forEach(t => t.restore());
    if (DomType.is(focused, HTMLElement))
      focused.focus({ preventScroll: true });
  }
}
