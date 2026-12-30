/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { DomResources } from "../../dom-resources.js";
import { Resources } from "../../resources.js";
import { PointerDragResources } from "./pointer-drag.resources.js";

export class PointerDrag {
  private readonly element: HTMLElement;
  private readonly pointerId: number;
  private isStarted: boolean = false;
  private stopListening: (() => void) | null;

  public constructor(element: HTMLElement, press: PointerEvent, move: (event: PointerEvent) => void, end: () => void, cancel: () => void, escape: () => void = cancel) {
    this.element = element;
    this.pointerId = press.pointerId;
    const document = element.ownerDocument;
    const view = document.defaultView as Window;
    const isInside = (event: PointerEvent): boolean => event.clientX >= 0 && event.clientY >= 0 && event.clientX < view.innerWidth && event.clientY < view.innerHeight;
    const isOwn = (event: PointerEvent): boolean => event.pointerId === this.pointerId;
    const onMove = (event: PointerEvent): void => {
      if (!isOwn(event))
        return;
      if ((event.buttons & PointerDragResources.primaryButtons) === 0 || !isInside(event))
        cancel();
      else
        move(event);
    };
    const onUp = (event: PointerEvent): void => {
      if (isOwn(event))
        end();
    };
    const onLost = (event: PointerEvent): void => {
      if (isOwn(event))
        cancel();
    };
    const onBlur = (): void => cancel();
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== DomResources.escapeKey || !this.isStarted)
        return;
      event.preventDefault();
      event.stopPropagation();
      escape();
    };
    document.addEventListener(DomResources.pointermoveEvent, onMove);
    document.addEventListener(PointerDragResources.pointerupEvent, onUp);
    document.addEventListener(PointerDragResources.pointercancelEvent, onLost);
    element.addEventListener(PointerDragResources.lostpointercaptureEvent, onLost);
    document.addEventListener(DomResources.keydownEvent, onKey, { capture: true });
    view.addEventListener(Resources.blurEvent, onBlur);
    this.stopListening = () => {
      document.removeEventListener(DomResources.pointermoveEvent, onMove);
      document.removeEventListener(PointerDragResources.pointerupEvent, onUp);
      document.removeEventListener(PointerDragResources.pointercancelEvent, onLost);
      element.removeEventListener(PointerDragResources.lostpointercaptureEvent, onLost);
      document.removeEventListener(DomResources.keydownEvent, onKey, { capture: true });
      view.removeEventListener(Resources.blurEvent, onBlur);
    };
  }

  public start(): void {
    this.isStarted = true;
    this.element.setPointerCapture(this.pointerId);
  }

  public stop(): void {
    this.stopListening?.();
    this.stopListening = null;
    if (this.element.hasPointerCapture(this.pointerId))
      this.element.releasePointerCapture(this.pointerId);
  }
}
