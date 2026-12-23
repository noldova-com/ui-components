/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { Resources } from "../../resources.js";
import { VirtualListResources } from "../components/virtual-list/virtual-list.resources.js";
import { PointerDragResources } from "../services/pointer-drag.resources.js";

// A press of the mouse on a light row, whose element the full one replaced under it. The browser forgets what was pressed with the element, so this one
// selects the text the pointer is dragged over and gives a click to what the full row shows there.
export class VirtualLightPress {
  private readonly document: Document;
  private readonly x: number;
  private readonly y: number;
  private readonly start: CaretPosition | null;

  public constructor(document: Document, event: PointerEvent, signal: AbortSignal) {
    this.document = document;
    this.x = event.clientX;
    this.y = event.clientY;
    this.start = document.caretPositionFromPoint(this.x, this.y);
    document.addEventListener(Resources.pointerMoveEvent, t => this.select(t), { capture: true, signal });
    document.addEventListener(PointerDragResources.pointerupEvent, t => this.click(t), { capture: true, once: true, signal });
  }

  private select(event: PointerEvent): void {
    const end = this.document.caretPositionFromPoint(event.clientX, event.clientY);
    if (!this.isClick(event) && !Object.isNull(this.start) && !Object.isNull(end))
      this.document.getSelection()?.setBaseAndExtent(this.start.offsetNode, this.start.offset, end.offsetNode, end.offset);
  }

  private click(event: PointerEvent): void {
    if (this.isClick(event))
      this.document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>(VirtualListResources.virtualListClickedSelector)?.click();
  }

  private isClick(event: PointerEvent): boolean {
    return Math.hypot(event.clientX - this.x, event.clientY - this.y) < VirtualListResources.virtualListClickReach;
  }
}
