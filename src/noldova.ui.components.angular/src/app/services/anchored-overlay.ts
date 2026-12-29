/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type GlobalPositionStrategy, type OverlayRef, createGlobalPositionStrategy, createOverlayRef } from "@angular/cdk/overlay";
import type { ComponentPortal, TemplatePortal } from "@angular/cdk/portal";
import { type ComponentRef, type EmbeddedViewRef, type Injector, type Signal, type WritableSignal, afterEveryRender, effect, signal, untracked } from "@angular/core";
import { type Observable, Subject } from "rxjs";

import "@noldova/context.core";

import { OverlayLayerUse } from "../enums/overlay-layer-use.js";
import type { IResizeObservers } from "../interfaces/i-resize-observers.js";
import type { ITimeSource } from "../interfaces/i-time-source.js";
import { ClockTokens } from "../models/clock-tokens.js";
import { ContentMovedEvent } from "../models/content-moved-event.js";
import { DomNode } from "../models/dom-node.js";
import { ElementVisibility } from "../models/element-visibility.js";
import type { OverlayAnchoring } from "../models/overlay-anchoring.js";
import type { OverlayPlacement } from "../models/overlay-placement.js";
import type { OverlaySide } from "../models/overlay-side.js";
import { OverlayLayerTokens } from "../models/overlay-layer-tokens.js";
import { PlacedBoxes } from "../models/placed-boxes.js";
import { ResizeTokens } from "../models/resize-tokens.js";
import { ScrolledBox } from "../models/scrolled-box.js";
import { DomResources } from "../../dom-resources.js";
import { AnchoredOverlayResources } from "./anchored-overlay.resources.js";
import type { LayeredPane } from "./layered-pane.js";
import { OverlayBoundsService } from "./overlay-bounds.service.js";
import type { OverlayLayers } from "./overlay-layers.js";
import { OverlayOriginsService } from "./overlay-origins.service.js";

export class AnchoredOverlay {
  // A scroll stops at a whole device pixel, so an element scrolled just into view may reach this far past the edge.
  private static readonly SCROLL_ROUNDING: number = 1;

  private readonly injector: Injector;
  private readonly overlay: OverlayRef;
  private readonly strategy: GlobalPositionStrategy;
  private readonly bounds: OverlayBoundsService;
  private readonly origins: OverlayOriginsService;
  private readonly layers: OverlayLayers | null;
  private readonly layered: LayeredPane | null;
  private readonly timeSource: ITimeSource;
  private readonly observers: IResizeObservers;
  private readonly cleanups: (() => void)[] = [];
  private readonly originLostValue: Subject<void> = new Subject<void>();
  private origin: Element | null = null;
  private originAt: DOMRect | null = null;
  private area: (() => DOMRect) | null = null;
  private avoided: (() => OverlaySide) | null = null;
  private anchoring: OverlayAnchoring | null = null;
  private sizes: ResizeObserver | null = null;
  private cancelFrame: (() => void) | null = null;
  private placementValue: OverlayPlacement | null = null;
  private readonly side: WritableSignal<OverlaySide | null> = signal(null);
  private placedWidth: number | null = null;
  private placedHeight: number = 0;
  private placedBoxesValue: PlacedBoxes | null = null;
  private readonly changes: MutationObserver = new MutationObserver(() => {
    this.isChanged = true;
  });
  private isChanged: boolean = false;
  private direction: string | null = null;
  private isReset: boolean = false;
  // The focused element inside the pane, which focus and each placement bring into view; null once the reader has scrolled it away. Opening
  // measures nothing for it unless the pane is cut.
  private shownFocus: Element | null = null;
  // The parts around that element, their sizes and where they were scrolled to, as it was last noted; empty until a cut pane opens, the pane's
  // first layout or a focus tells.
  private shownIn: readonly ScrolledBox[] = [];

  public constructor(injector: Injector, panelClass: string, layerUse: OverlayLayerUse = OverlayLayerUse.Never) {
    this.injector = injector;
    this.bounds = injector.get(OverlayBoundsService);
    this.origins = injector.get(OverlayOriginsService);
    this.layers = injector.get(OverlayLayerTokens.layers);
    this.timeSource = injector.get(ClockTokens.timeSource);
    this.observers = injector.get(ResizeTokens.observers);
    this.strategy = createGlobalPositionStrategy(injector);
    this.overlay = createOverlayRef(injector, { positionStrategy: this.strategy, panelClass });
    this.layered = Object.isNull(this.layers) || layerUse === OverlayLayerUse.Never ? null
      : this.layers.paneOf(this.overlay, layerUse === OverlayLayerUse.TakingFocus, () => this.observeSize());
    this.overlay.detachments().subscribe(() => this.release());
    this.reset();
    this.isReset = true;
  }

  public get overlayRef(): OverlayRef {
    return this.overlay;
  }

  public get element(): HTMLElement {
    return this.overlay.overlayElement;
  }

  public get isOpen(): boolean {
    return this.overlay.hasAttached();
  }

  public get placement(): OverlayPlacement | null {
    return this.placementValue;
  }

  public get placedSide(): Signal<OverlaySide | null> {
    return this.side;
  }

  public get placedBoxes(): PlacedBoxes | null {
    return this.placedBoxesValue;
  }

  public get detachments(): Observable<void> {
    return this.overlay.detachments();
  }

  public get outsidePointerEvents(): Observable<MouseEvent> {
    return this.overlay.outsidePointerEvents();
  }

  public get keydownEvents(): Observable<KeyboardEvent> {
    return this.overlay.keydownEvents();
  }

  public get originLost(): Observable<void> {
    return this.originLostValue;
  }

  public openComponent<T>(portal: ComponentPortal<T>, origin: Element, anchoring: OverlayAnchoring, area: (() => DOMRect) | null = null,
    avoided: (() => OverlaySide) | null = null): ComponentRef<T> {
    const attached = this.overlay.attach(portal);
    this.follow(origin, anchoring, area, avoided);
    return attached;
  }

  public openTemplate<T>(portal: TemplatePortal<T>, origin: Element, anchoring: OverlayAnchoring): EmbeddedViewRef<T> {
    const attached = this.overlay.attach(portal);
    this.follow(origin, anchoring);
    return attached;
  }

  public follow(origin: Element, anchoring: OverlayAnchoring, area: (() => DOMRect) | null = null, avoided: (() => OverlaySide) | null = null): void {
    const isScrolledAway = this.hasScrolledAway();
    this.release();
    this.origin = origin;
    this.origins.remember(this.overlay.overlayElement, origin);
    this.anchoring = anchoring;
    this.area = area;
    this.avoided = avoided;
    const reposition = (): void => this.reposition();
    const pane = this.element;
    // The browser focuses the element again as the reader comes back to the window, wherever it is scrolled to.
    const focused = (): void => this.noteScroll();
    const scrolled = (event: Event): void => {
      const target = event.target;
      if (!DomNode.isNode(target) || pane.contains(target))
        this.noteScroll();
      else if (target.contains(origin) && this.hasOriginMoved(origin))
        this.originLostValue.next();
    };
    const moved = (event: Event): void => {
      if (!(event instanceof ContentMovedEvent) || !event.isAround(origin))
        return;
      if (event.shows(this.boxOf(origin))) {
        this.reposition();
        return;
      }
      if (!Object.isNull(this.focusInside()))
        event.holder.focus({ preventScroll: true });
      this.originLostValue.next();
    };
    this.observeSize();
    const hidden = this.observers.create(() => {
      if (!ElementVisibility.isDrawn(origin))
        this.originLostValue.next();
    });
    hidden.observe(origin);
    this.changes.observe(this.element, AnchoredOverlayResources.overlayContentChanges);
    const rendered = untracked(() => afterEveryRender({
      read: () => {
        const isChanged = this.changes.takeRecords().length > 0 || this.isChanged;
        this.isChanged = false;
        if (!isChanged || !this.hasResized())
          return;
        const originAt = this.originAt;
        this.reposition();
        this.originAt = originAt;
      }
    }, { injector: this.injector }));
    window.addEventListener(DomResources.resizeEvent, reposition);
    pane.addEventListener(DomResources.focusInEvent, focused);
    document.addEventListener(DomResources.scrollEvent, scrolled, { capture: true, passive: true });
    document.addEventListener(DomResources.contentMovedEvent, moved, { capture: true });
    this.cleanups.push(
      () => this.sizes?.disconnect(),
      () => this.changes.disconnect(),
      () => rendered.destroy(),
      () => hidden.disconnect(),
      () => this.cancelFrame?.(),
      () => this.cancelFrame = null,
      () => window.removeEventListener(DomResources.resizeEvent, reposition),
      () => pane.removeEventListener(DomResources.focusInEvent, focused),
      () => document.removeEventListener(DomResources.scrollEvent, scrolled, { capture: true }),
      () => document.removeEventListener(DomResources.contentMovedEvent, moved, { capture: true }));
    this.layered?.open(origin);
    this.reposition();
    this.followAreas();
    this.shownFocus = isScrolledAway ? null : this.focusInside();
    // A context menu's row has the focus before its pane is placed, so no focus event tells of it. A cut pane scrolls, and notes where it stands at
    // once: the browser first tells of its size only after the frame's callbacks, and the reader may have scrolled by then.
    if (!Object.isNull(this.placementValue) && !Object.isNull(this.placementValue.maxHeight))
      this.showFocus();
  }

  public reposition(): void {
    if (Object.isNull(this.origin) || Object.isNull(this.anchoring))
      return;
    this.noteUntoldScroll();
    const element = this.element;
    const direction = this.origin.matches(DomResources.rightToLeftSelector) ? DomResources.rightToLeftDirection : DomResources.leftToRightDirection;
    if (direction !== this.direction) {
      this.overlay.setDirection(direction);
      this.direction = direction;
    }
    if (!this.isReset)
      this.reset();
    const originAt = this.boxOf(this.origin);
    this.originAt = originAt;
    const anchor = Object.isNull(this.area) ? originAt : this.area();
    let bounds = this.bounds.boundsFor(this.origin, t => this.boxOf(t));
    if (!Object.isNull(this.avoided)) {
      bounds = bounds.clearOf(this.avoided(), anchor);
      element.style.maxWidth = `${bounds.right - bounds.left}px`;
    }
    const size = this.boxOf(element);
    const placement = bounds.place(anchor, size.width, size.height, this.anchoring);
    element.style.maxHeight = Object.isNull(placement.maxHeight) ? String.empty : `${placement.maxHeight}px`;
    this.strategy.left(`${placement.left}px`).top(`${placement.top}px`);
    this.overlay.updatePosition();
    const height = Object.isNull(placement.maxHeight) ? size.height : Math.min(size.height, placement.maxHeight);
    const pane = new DOMRectReadOnly(size.left + placement.left, size.top + placement.top, size.width, height);
    untracked(() => this.layered?.place(pane));
    this.showFocus();
    this.placementValue = placement;
    this.side.set(placement.side);
    this.placedWidth = size.width;
    this.placedHeight = height;
    this.placedBoxesValue = new PlacedBoxes(DOMRectReadOnly.fromRect(originAt), pane);
    this.isReset = false;
    this.changes.takeRecords();
    this.isChanged = false;
  }

  public close(): void {
    this.overlay.detach();
  }

  public dispose(): void {
    this.overlay.dispose();
  }

  // Made again when the pane moves to or from the app's layer, by that document's window, whose frames the pane is laid out in.
  private observeSize(): void {
    this.sizes?.disconnect();
    this.sizes = this.observers.create(entries => {
      if (!Object.isNull(this.shownFocus) && this.shownIn.length === 0)
        this.shownIn = this.boxesAround(this.shownFocus);
      if (entries.some(t => this.hasResizedTo(t.borderBoxSize[0])))
        this.cancelFrame ??= this.timeSource.frame(() => {
          this.cancelFrame = null;
          this.reposition();
        });
    }, this.element);
    this.sizes.observe(this.element);
  }

  private followAreas(): void {
    if (Object.isNull(this.layers) || Object.isNull(this.layered))
      return;
    const layer = this.layers.layer;
    let seen = untracked(layer.areas);
    const areas = untracked(() => effect(() => {
      const covered = layer.areas();
      if (covered !== seen)
        untracked(() => this.reposition());
      seen = covered;
    }, { injector: this.injector }));
    this.cleanups.push(() => areas.destroy());
  }

  private showFocus(): void {
    if (Object.isNull(this.shownFocus) || this.shownFocus !== this.focusInside())
      return;
    this.shownFocus.scrollIntoView({ block: DomResources.nearestEdge });
    this.shownIn = this.boxesAround(this.shownFocus);
  }

  private focusInside(): Element | null {
    return DomNode.focusedIn(this.element);
  }

  // Noted when the reader scrolls, since the window's resize event comes only after the pane and its content have been cut.
  private noteScroll(before: readonly ScrolledBox[] = []): void {
    const focused = this.focusInside();
    this.shownFocus = !Object.isNull(focused) && this.isInView(focused, before) ? focused : null;
    this.shownIn = Object.isNull(this.shownFocus) ? [] : this.boxesAround(this.shownFocus);
  }

  // A scroll the browser hasn't told of yet, as it tells of the window's new size first in a frame with both. That size has already cut the
  // pane or its content, so the scroll counts by the sizes from before.
  private noteUntoldScroll(): void {
    if (this.shownIn.some(t => t.hasScrolled()))
      this.noteScroll(this.shownIn);
  }

  // Whether the pane, open already, holds a focused element the reader scrolled away, which following another origin leaves there.
  private hasScrolledAway(): boolean {
    if (Object.isNull(this.origin))
      return false;
    this.noteUntoldScroll();
    return Object.isNull(this.shownFocus) && !Object.isNull(this.focusInside());
  }

  private boxesAround(element: Element): readonly ScrolledBox[] {
    const boxes: ScrolledBox[] = [];
    for (let around = element.parentElement; !Object.isNull(around) && this.element.contains(around); around = around.parentElement)
      boxes.push(new ScrolledBox(around));
    return boxes;
  }

  private isInView(element: Element, before: readonly ScrolledBox[]): boolean {
    const { top, right, bottom, left } = element.getBoundingClientRect();
    for (let around = element.parentElement; !Object.isNull(around) && this.element.contains(around); around = around.parentElement) {
      const box = around.getBoundingClientRect();
      const noted = before.find(t => t.element === around) ?? box;
      const slack = AnchoredOverlay.SCROLL_ROUNDING;
      if (around.scrollHeight > around.clientHeight && (top < box.top - slack || bottom > box.top + noted.height + slack)
        || around.scrollWidth > around.clientWidth && (left < box.left - slack || right > box.left + noted.width + slack))
        return false;
    }
    return true;
  }

  private reset(): void {
    const element: HTMLElement | null = this.overlay.overlayElement;
    if (Object.isNull(element))
      return;
    element.style.maxHeight = String.empty;
    element.style.maxWidth = String.empty;
    this.strategy.left(AnchoredOverlayResources.zeroPixels).top(AnchoredOverlayResources.zeroPixels);
    this.overlay.updatePosition();
  }

  private release(): void {
    this.cleanups.splice(0).forEach(t => t());
    if (!this.isReset)
      this.reset();
    // The reset reaches the element only while the pane is attached, so a closed one keeps its old place until it opens again.
    this.isReset = this.overlay.hasAttached();
    this.layered?.close();
    this.origin = null;
    this.originAt = null;
    this.shownFocus = null;
    this.shownIn = [];
    this.area = null;
    this.avoided = null;
    this.anchoring = null;
    this.placementValue = null;
    this.side.set(null);
    this.placedWidth = null;
    this.placedHeight = 0;
    this.placedBoxesValue = null;
  }

  private hasResizedTo(box: ResizeObserverSize | undefined): boolean {
    return Object.isUndefined(box) || this.differsFrom(box.inlineSize, box.blockSize);
  }

  private hasResized(): boolean {
    const box = this.element.getBoundingClientRect();
    return this.differsFrom(box.width, box.height);
  }

  private differsFrom(width: number, height: number): boolean {
    return Object.isNull(this.placedWidth) || Math.abs(width - this.placedWidth) >= 1 || Math.abs(height - this.placedHeight) >= 1;
  }

  private hasOriginMoved(origin: Element): boolean {
    const now = this.boxOf(origin);
    return now.left !== this.originAt?.left || now.top !== this.originAt.top;
  }

  private boxOf(element: Element): DOMRect {
    return Object.isNull(this.layers) ? element.getBoundingClientRect() : this.layers.boxOf(element);
  }
}
