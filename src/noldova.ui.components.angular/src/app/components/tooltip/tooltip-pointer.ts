/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DomType } from "../../models/dom-type.js";
import type { PlacedBoxes } from "../../models/placed-boxes.js";
import { PointerGraceArea } from "../../models/pointer-grace-area.js";
import type { ITooltipPointerOwner } from "../../interfaces/i-tooltip-pointer-owner.js";
import { DomResources } from "../../../dom-resources.js";
import { TooltipDirectiveResources } from "./tooltip-directive.resources.js";

// Follows the pointer by its place while a tooltip shows. The tooltip takes no press, click or wheel turn, which go to what lies under it (#1070),
// so its own events can't tell that the pointer is on it. Only where it lies over a web page inside the page, which keeps the pointer's moves to
// itself, does a cover on that part take the pointer, as it would be lost there. In the app's layer, a window of its own that tells the page what
// happens there, nothing of the page lies under the tooltip.
export class TooltipPointer {
  private readonly document: Document;
  private readonly host: HTMLElement;
  private readonly pane: HTMLElement;
  private readonly owner: ITooltipPointerOwner;
  private isInside: boolean = false;
  private isPassing: boolean = false;
  private covers: readonly HTMLElement[] = [];
  private covered: PlacedBoxes | null = null;
  private area: PointerGraceArea | null = null;
  private readonly move: (event: PointerEvent) => void = event => this.follow(event);
  private readonly out: (event: PointerEvent) => void = event => {
    if (!Object.isNull(event.relatedTarget) || (!this.isInside && Object.isNull(this.area)))
      return;
    if (this.isElsewhere)
      this.pass();
    else
      this.lose();
  };
  private readonly down: (event: PointerEvent) => void = event => {
    const boxes = this.owner.placedBoxes;
    if (!Object.isNull(boxes) && TooltipPointer.isIn(boxes.pane, TooltipPointer.pointOf(event)) && !TooltipPointer.isPartOf(this.pane, event.target))
      this.owner.press();
  };

  public constructor(document: Document, host: HTMLElement, pane: HTMLElement, owner: ITooltipPointerOwner) {
    this.document = document;
    this.host = host;
    this.pane = pane;
    this.owner = owner;
    this.cover(owner.placedBoxes);
    this.document.addEventListener(DomResources.pointerOverEvent, this.move, { capture: true, passive: true });
    this.document.addEventListener(DomResources.pointermoveEvent, this.move, { capture: true, passive: true });
    this.document.addEventListener(DomResources.pointerOutEvent, this.out, { capture: true, passive: true });
    this.document.addEventListener(DomResources.pointerDownEvent, this.down, { capture: true, passive: true });
  }

  public get isOnTooltip(): boolean {
    return this.isInside;
  }

  private get isElsewhere(): boolean {
    return this.pane.ownerDocument !== this.document;
  }

  public leaveHost(point: DOMPoint, boxes: PlacedBoxes, isPassing: boolean): void {
    if (TooltipPointer.isIn(boxes.pane, point))
      this.enter();
    else
      this.cross(point, boxes.origin, boxes.pane);
    if (isPassing && (this.isInside || !Object.isNull(this.area)))
      this.pass();
  }

  public stop(): void {
    this.uncover();
    this.document.removeEventListener(DomResources.pointerOverEvent, this.move, { capture: true });
    this.document.removeEventListener(DomResources.pointermoveEvent, this.move, { capture: true });
    this.document.removeEventListener(DomResources.pointerOutEvent, this.out, { capture: true });
    this.document.removeEventListener(DomResources.pointerDownEvent, this.down, { capture: true });
  }

  private follow(event: PointerEvent): void {
    const boxes = this.owner.placedBoxes;
    if (Object.isNull(boxes))
      return;
    if (boxes !== this.covered)
      this.cover(boxes);
    if (this.isPassing) {
      this.isPassing = false;
      this.owner.keep();
    }
    const point = TooltipPointer.pointOf(event);
    if (TooltipPointer.isPartOf(this.pane, event.target) && this.isOverControl(event))
      this.uncover();
    const isOnPage = DomType.is(event.target, Element) && event.target.matches(TooltipDirectiveResources.embeddedPageSelector);
    if (TooltipPointer.isPartOf(this.host, event.target)) {
      if (this.isInside || !Object.isNull(this.area))
        this.owner.keep();
      this.isInside = false;
      this.area = null;
    }
    else if (TooltipPointer.isIn(boxes.pane, point)) {
      if (isOnPage)
        this.cover(boxes);
      if (!this.isInside)
        this.enter();
    }
    else if (this.isInside) {
      this.isInside = false;
      this.cover(boxes);
      this.cross(point, boxes.pane, boxes.origin);
      this.limitCrossing(isOnPage);
      this.owner.release(event.target);
    }
    else if (!Object.isNull(this.area)) {
      if (this.area.contains(point))
        this.limitCrossing(isOnPage);
      else
        this.lose();
    }
  }

  // A web page inside the page tells one pointerover and nothing more until the pointer leaves it, so the way across it has a time instead of a place.
  private limitCrossing(isOnPage: boolean): void {
    if (Object.isNull(this.area))
      return;
    if (isOnPage)
      this.owner.loseUnlessBack();
    else
      this.owner.keep();
  }

  private enter(): void {
    this.isInside = true;
    this.area = null;
    this.owner.keep();
  }

  private cross(point: DOMPoint, from: DOMRectReadOnly, to: DOMRectReadOnly): void {
    const area = new PointerGraceArea(point, from, to);
    if (!area.contains(point)) {
      this.lose();
      return;
    }
    this.area = area;
    this.owner.keep();
  }

  // The pointer went from one window to the other, or out of both, which the next event tells, or none.
  private pass(): void {
    this.isPassing = true;
    this.owner.pass();
  }

  private lose(): void {
    this.isInside = false;
    this.isPassing = false;
    this.area = null;
    this.owner.lose();
  }

  // Something of the page, such as a menu, may lie over the web page inside it, and its controls take their presses under a tooltip too.
  private isOverControl(event: PointerEvent): boolean {
    const under = this.document.elementsFromPoint(event.clientX, event.clientY).find(t => !this.pane.contains(t));
    return under?.matches(TooltipDirectiveResources.embeddedPageSelector) !== true;
  }

  private cover(boxes: PlacedBoxes | null): void {
    this.uncover();
    this.covered = boxes;
    if (Object.isNull(boxes) || this.isElsewhere)
      return;
    const pages = [...this.document.querySelectorAll(TooltipDirectiveResources.embeddedPageSelector)].map(t => TooltipPointer.sharedPart(boxes.pane, t.getBoundingClientRect()));
    this.covers = pages.filter(t => t.width > 0 && t.height > 0).map(t => {
      const cover = this.document.createElement(TooltipDirectiveResources.coverElement);
      cover.style.cssText = TooltipDirectiveResources.formatCoverStyle(t);
      this.pane.append(cover);
      return cover;
    });
  }

  private uncover(): void {
    for (const cover of this.covers)
      cover.remove();
    this.covers = [];
  }

  private static sharedPart(one: DOMRectReadOnly, other: DOMRectReadOnly): DOMRectReadOnly {
    const left = Math.max(one.left, other.left);
    const top = Math.max(one.top, other.top);
    return new DOMRectReadOnly(left, top, Math.max(0, Math.min(one.right, other.right) - left), Math.max(0, Math.min(one.bottom, other.bottom) - top));
  }

  private static isPartOf(element: HTMLElement, target: EventTarget | null): boolean {
    return DomType.is(target, Node) && element.contains(target);
  }

  private static isIn(box: DOMRectReadOnly, point: DOMPoint): boolean {
    return point.x >= box.left && point.x < box.right && point.y >= box.top && point.y < box.bottom;
  }

  private static pointOf(event: PointerEvent): DOMPoint {
    return new DOMPoint(event.clientX, event.clientY);
  }
}
