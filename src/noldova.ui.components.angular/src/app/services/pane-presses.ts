/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { ITimeSource } from "../interfaces/i-time-source.js";
import { DomResources } from "../../dom-resources.js";
import { PanePressesResources } from "./pane-presses.resources.js";

// The presses that start in a pane, each followed by its own pointer to its release or its cancellation, wherever that comes. It tells once no
// pointer is held any more and one was released, after that one's click.
export class PanePresses {
  private readonly pane: HTMLElement;
  private readonly timeSource: ITimeSource;
  private readonly released: () => void;
  private readonly held: Map<number, AbortController> = new Map();
  private readonly starts: AbortController = new AbortController();
  private hasReleased: boolean = false;
  private cancelTelling: (() => void) | null = null;

  public constructor(pane: HTMLElement, timeSource: ITimeSource, released: () => void) {
    this.pane = pane;
    this.timeSource = timeSource;
    this.released = released;
    pane.addEventListener(DomResources.pointerDownEvent, event => this.follow(event.pointerId), { signal: this.starts.signal });
  }

  public dispose(): void {
    this.starts.abort();
    this.held.forEach(t => t.abort());
    this.held.clear();
    this.cancelTelling?.();
  }

  private follow(pointer: number): void {
    this.cancelTelling?.();
    this.cancelTelling = null;
    this.held.get(pointer)?.abort();
    const press = new AbortController();
    this.held.set(pointer, press);
    const end = (event: PointerEvent): void => {
      if (event.pointerId !== pointer)
        return;
      press.abort();
      this.held.delete(pointer);
      this.hasReleased ||= event.type === PanePressesResources.pointerUpEvent;
      if (this.held.size === 0 && this.hasReleased)
        this.tell();
    };
    const document = this.pane.ownerDocument;
    document.addEventListener(PanePressesResources.pointerUpEvent, end, { capture: true, signal: press.signal });
    document.addEventListener(PanePressesResources.pointerCancelEvent, end, { capture: true, signal: press.signal });
  }

  private tell(): void {
    this.cancelTelling = this.timeSource.after(() => {
      this.cancelTelling = null;
      this.hasReleased = false;
      this.released();
    }, 0);
  }
}
