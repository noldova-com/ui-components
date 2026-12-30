/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { ITimeSource } from "../interfaces/i-time-source.js";
import { DomType } from "../models/dom-type.js";
import type { PointerGraceArea } from "../models/pointer-grace-area.js";
import { DomResources } from "../../dom-resources.js";
import { TooltipDirectiveResources } from "../components/tooltip/tooltip-directive.resources.js";
import { WindowPlaces } from "./window-places.js";

// The pointer's way across the gap between a control and what it opened. It may take as long as it wants there, and is lost once it strays from
// the way. On a web page inside the page, which tells the document one pointerover and nothing more, the way has a short time instead of a place.
export class PointerCrossing {
  private readonly document: Document;
  private readonly timeSource: ITimeSource;
  private readonly places: WindowPlaces;
  private cancelLimit: (() => void) | null = null;
  private stopFollowing: (() => void) | null = null;

  public constructor(document: Document, timeSource: ITimeSource, places: WindowPlaces) {
    this.document = document;
    this.timeSource = timeSource;
    this.places = places;
  }

  // Of the pointerleave of the side it comes from. False says that the pointer is already elsewhere. The pointer is lost where it strays, or late once its time is up.
  public begin(event: PointerEvent, from: Element, toward: Element, area: PointerGraceArea, lose: () => void, expire: () => void = lose): boolean {
    const crosses = WindowPlaces.crosses(event, from, toward);
    if (!(crosses || DomType.is(event.relatedTarget, Node)) || !area.contains(this.places.pointOf(event)))
      return false;
    this.stop();
    // It may as well have left the window, which no later move would tell.
    if (crosses)
      this.limit(expire, WindowPlaces.handoverTime);
    else if (PointerCrossing.isPage(event.relatedTarget))
      this.limit(expire, TooltipDirectiveResources.tooltipCrossingDelay);
    const move = (moved: PointerEvent): void => {
      if (DomType.is(moved.target, Node) && (toward.contains(moved.target) || from.contains(moved.target)))
        this.stop();
      else if (!area.contains(this.places.pointOf(moved)))
        lose();
      else if (PointerCrossing.isPage(moved.target))
        this.limit(expire, TooltipDirectiveResources.tooltipCrossingDelay);
      else
        this.endLimit();
    };
    this.document.addEventListener(DomResources.pointerOverEvent, move, { capture: true, passive: true });
    this.document.addEventListener(DomResources.pointermoveEvent, move, { capture: true, passive: true });
    this.stopFollowing = () => {
      this.document.removeEventListener(DomResources.pointerOverEvent, move, { capture: true });
      this.document.removeEventListener(DomResources.pointermoveEvent, move, { capture: true });
    };
    return true;
  }

  public stop(): void {
    this.endLimit();
    this.stopFollowing?.();
    this.stopFollowing = null;
  }

  private limit(expire: () => void, time: number): void {
    this.endLimit();
    this.cancelLimit = this.timeSource.after(expire, time);
  }

  private endLimit(): void {
    this.cancelLimit?.();
    this.cancelLimit = null;
  }

  private static isPage(target: EventTarget | null): boolean {
    return DomType.is(target, Element) && target.matches(TooltipDirectiveResources.embeddedPageSelector);
  }
}
