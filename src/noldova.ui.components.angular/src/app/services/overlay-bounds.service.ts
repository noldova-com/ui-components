/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT, isPlatformBrowser } from "@angular/common";
import { DestroyRef, Injectable, PLATFORM_ID, inject } from "@angular/core";

import { OverlayBounds } from "../models/overlay-bounds.js";
import { DomResources } from "../../dom-resources.js";
import { OverlayBoundsServiceResources } from "./overlay-bounds-service.resources.js";

@Injectable({ providedIn: "root" })
export class OverlayBoundsService {
  private readonly document: Document = inject(DOCUMENT);
  private readonly isInBrowser: boolean = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly looks: Map<string, number> = new Map();
  private readonly holder: HTMLElement = this.placeHolder();
  private readonly gapProbe: HTMLElement = this.placeProbe(OverlayBoundsServiceResources.overlayGapLook);
  private readonly panelMarginProbe: HTMLElement = this.placeProbe(OverlayBoundsServiceResources.panelMarginLook);
  private readonly windowRowProbe: HTMLElement = this.placeProbe(OverlayBoundsServiceResources.windowRowLook);
  private readonly statusBarProbe: HTMLElement = this.placeProbe(OverlayBoundsServiceResources.statusBarLook);
  private readonly changes: MutationObserver | null = this.watchChanges();

  public get gap(): number {
    return this.look(OverlayBoundsServiceResources.overlayGapLook, this.gapProbe);
  }

  public boundsFor(origin: Element, boxOf: (element: Element) => DOMRect = t => t.getBoundingClientRect()): OverlayBounds {
    const gap = this.gap;
    const view = this.document.documentElement;
    const edge = origin.closest(OverlayBoundsServiceResources.chromeSelector)?.getAttribute(OverlayBoundsServiceResources.chromeAttribute);
    const row = this.look(OverlayBoundsServiceResources.windowRowLook, this.windowRowProbe);
    const isOverRow = edge === OverlayBoundsServiceResources.topChrome || OverlayBoundsService.standsWithin(boxOf(origin), row)
      || OverlayBoundsService.isInOverlayAbove(origin, row + gap, boxOf);
    const top = isOverRow ? gap : row + gap;
    const bottom = view.clientHeight - (edge === OverlayBoundsServiceResources.bottomChrome ? gap : this.look(OverlayBoundsServiceResources.statusBarLook, this.statusBarProbe) + gap);
    const side = Object.isNullOrUndefined(edge) ? gap : this.look(OverlayBoundsServiceResources.panelMarginLook, this.panelMarginProbe);
    return new OverlayBounds(top, view.clientWidth - side, bottom, side, origin.matches(DomResources.rightToLeftSelector));
  }

  private watchChanges(): MutationObserver | null {
    if (!this.isInBrowser)
      return null;
    const clear = (): void => this.looks.clear();
    const changes = new MutationObserver(clear);
    changes.observe(this.document.documentElement, { attributes: true });
    changes.observe(this.document.body, { attributes: true });
    window.addEventListener(DomResources.resizeEvent, clear);
    inject(DestroyRef).onDestroy(() => {
      changes.disconnect();
      window.removeEventListener(DomResources.resizeEvent, clear);
      this.holder.remove();
    });
    return changes;
  }

  private look(name: string, probe: HTMLElement): number {
    if (!Object.isNull(this.changes) && this.changes.takeRecords().length > 0)
      this.looks.clear();
    const kept = this.looks.get(name);
    if (!Object.isUndefined(kept))
      return kept;
    const measured = this.measure(probe);
    this.looks.set(name, measured);
    return measured;
  }

  private placeHolder(): HTMLElement {
    const holder = this.document.createElement("div");
    holder.style.position = "fixed";
    holder.style.visibility = "hidden";
    holder.setAttribute(DomResources.ariaHiddenAttribute, String(true));
    if (this.isInBrowser)
      this.document.body.appendChild(holder);
    return holder;
  }

  private placeProbe(look: string): HTMLElement {
    const probe = this.document.createElement("div");
    probe.style.height = `var(${DomResources.formatLookVariable(look)})`;
    this.holder.appendChild(probe);
    return probe;
  }

  private measure(probe: HTMLElement): number {
    return probe.getBoundingClientRect().height;
  }

  // By its middle, since a row's own height and a control in it may differ by a part of a pixel at some zooms.
  private static standsWithin(box: DOMRect, height: number): boolean {
    const middle = box.top + box.height / 2;
    return box.height > 0 && middle >= 0 && middle < height;
  }

  // A menu opened from the row may start above the edge that other overlays keep, and the tooltip or submenu of its first row lines up with that row.
  // One that starts at the edge may stand a part of a pixel above it at some zooms.
  private static isInOverlayAbove(origin: Element, edge: number, boxOf: (element: Element) => DOMRect): boolean {
    const pane = origin.closest(OverlayBoundsServiceResources.overlaySelector);
    if (Object.isNull(pane))
      return false;
    const box = boxOf(pane);
    return box.height > 0 && box.top < edge - OverlayBoundsServiceResources.edgeTolerance;
  }
}
