/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { Resources } from "../../resources.js";
import { ContextMenuTriggerResources } from "../components/menu/context-menu-trigger.resources.js";
import { VirtualListResources } from "../components/virtual-list/virtual-list.resources.js";
import { PointerDragResources } from "../services/pointer-drag.resources.js";
import { DomType } from "./dom-type.js";

// A press of the mouse on a light row, whose element the full one replaced under it. The browser forgets what was pressed with the element, so this one
// selects the text the pointer is dragged over and sends the click a full row gets, with its button and keys, to what the full row shows there.
export class VirtualLightPress {
  private readonly document: Document;
  private readonly x: number;
  private readonly y: number;
  private readonly button: number;
  private readonly start: CaretPosition | null;
  private opensMenu: boolean = false;

  public constructor(document: Document, event: PointerEvent, signal: AbortSignal) {
    this.document = document;
    this.x = event.clientX;
    this.y = event.clientY;
    this.button = event.button;
    this.start = VirtualLightPress.isDragged(document.elementFromPoint(this.x, this.y)) ? null : document.caretPositionFromPoint(this.x, this.y);
    document.addEventListener(Resources.pointerMoveEvent, t => this.select(t), { capture: true, signal });
    document.addEventListener(VirtualListResources.virtualListDragStartEvent, t => this.keepSelecting(t), { capture: true, signal });
    document.addEventListener(VirtualListResources.virtualListMenuEvent, () => (this.opensMenu = true), { capture: true, signal });
    document.addEventListener(PointerDragResources.pointerupEvent, t => this.click(t), { capture: true, once: true, signal });
  }

  private select(event: PointerEvent): void {
    const end = this.document.caretPositionFromPoint(event.clientX, event.clientY);
    if (this.button === Resources.primaryButton && !this.isClick(event) && !Object.isNull(this.start) && !Object.isNull(end))
      this.document.getSelection()?.setBaseAndExtent(this.start.offsetNode, this.start.offset, end.offsetNode, end.offset);
  }

  // The text this press has selected lies under the place it began, where the browser takes the next move for a drag of that text, from the element
  // pressed, and sends no more of the pointer's events.
  private keepSelecting(event: Event): void {
    if (!Object.isNull(this.start))
      event.preventDefault();
  }

  // A link, an image or an app's own draggable element, or anything in one, is the browser's to drag, and selects no text.
  private static isDragged(element: Element | null): boolean {
    for (let at = element; !Object.isNull(at); at = at.parentElement)
      if (DomType.is(at, HTMLElement) && at.draggable)
        return true;
    return false;
  }

  // A press that opened a menu gives no click, as Ctrl and a click does on macOS.
  private click(event: PointerEvent): void {
    if (this.opensMenu || !this.isClick(event))
      return;
    const { clientX, clientY, screenX, screenY, ctrlKey, shiftKey, altKey, metaKey, pointerId, pointerType, view } = event;
    const type = this.button === Resources.middleButton ? ContextMenuTriggerResources.auxclickEvent : Resources.clickEvent;
    this.document.elementFromPoint(clientX, clientY)?.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, detail: 1,
      button: this.button, clientX, clientY, screenX, screenY, ctrlKey, shiftKey, altKey, metaKey, pointerId, pointerType, view }));
  }

  private isClick(event: PointerEvent): boolean {
    return Math.hypot(event.clientX - this.x, event.clientY - this.y) < VirtualListResources.virtualListClickReach;
  }
}
