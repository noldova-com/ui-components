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
import { LayerFocusResources } from "./layer-focus.resources.js";

// The page and the layer are two windows to the browser, and one to the person. The keyboard leaves the one before it reaches the other, and a press
// in the layer takes it from the page's field. An element isn't told that it lost the focus until the other window could have it.
export class LayerFocus {
  private static readonly HANDOVER_TIME: number = 100;

  private readonly layer: Document;
  private readonly page: Document;
  private readonly timeSource: ITimeSource;
  private readonly listening: AbortController = new AbortController();
  private readonly held: FocusEvent[] = [];
  private cancelWait: (() => void) | null = null;
  private isMoving: boolean = false;
  private isTelling: boolean = false;

  public constructor(layer: Document, page: Document, timeSource: ITimeSource) {
    this.layer = layer;
    this.page = page;
    this.timeSource = timeSource;
  }

  public start(): void {
    for (const from of [this.page, this.layer])
      for (const type of LayerFocusResources.lostEvents)
        from.defaultView?.addEventListener(type, event => this.hold(event, from), { capture: true, signal: this.listening.signal });
  }

  // What closes gives the keyboard back, so a loss still held gets the whole time once more.
  public stop(): void {
    this.listening.abort();
    if (Object.isNull(this.cancelWait))
      return;
    this.cancelWait();
    this.cancelWait = this.waitToTell();
  }

  // Moving an element to the other document takes its focus away, and it gets it back there.
  public move(moving: () => void): void {
    this.isMoving = true;
    try {
      moving();
    }
    finally {
      this.isMoving = false;
    }
  }

  private hold(event: FocusEvent, from: Document): void {
    const target = event.target;
    if (this.isTelling || !Object.isNull(event.relatedTarget) || !DomType.is(target, Element) || target.ownerDocument !== from)
      return;
    if (this.isMoving) {
      event.stopImmediatePropagation();
      return;
    }
    if (from.hasFocus())
      return;
    event.stopImmediatePropagation();
    this.held.push(event);
    this.cancelWait ??= this.waitToTell();
  }

  private waitToTell(): () => void {
    return this.timeSource.after(() => this.tell(), LayerFocus.HANDOVER_TIME);
  }

  private tell(): void {
    this.cancelWait = null;
    this.isTelling = true;
    try {
      for (const event of this.held.splice(0))
        if (DomType.is(event.target, Element) && !this.isKept(event.target))
          event.target.dispatchEvent(new FocusEvent(event.type, event));
    }
    finally {
      this.isTelling = false;
    }
  }

  private isKept(element: Element): boolean {
    const document = element.ownerDocument;
    return document === this.page && this.layer.hasFocus() || document.hasFocus() && document.activeElement === element;
  }
}
