/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ITimeSource } from "../interfaces/i-time-source.js";
import { LayerEventsResources } from "./layer-events.resources.js";
import { LayerFocus } from "./layer-focus.js";

// What happens in the layer's document, told to the page's, where the kit, the CDK and the app listen. Each event keeps its target, and comes in
// the phase its listeners in the page expect: a key after the layer's own elements have had it, a press before.
export class LayerEvents {
  private readonly layer: Document;
  private readonly page: Document;
  private readonly corner: () => DOMRect;
  private readonly focus: LayerFocus;
  private readonly listening: AbortController = new AbortController();

  public constructor(layer: Document, page: Document, corner: () => DOMRect, timeSource: ITimeSource) {
    this.layer = layer;
    this.page = page;
    this.corner = corner;
    this.focus = new LayerFocus(layer, page, timeSource);
  }

  public start(): void {
    this.focus.start();
    const { signal } = this.listening;
    const pass = (event: Event): void => this.pass(event);
    for (const type of LayerEventsResources.capturedEvents)
      this.layer.addEventListener(type, pass, { capture: true, signal });
    for (const type of LayerEventsResources.passiveEvents)
      this.layer.addEventListener(type, pass, { capture: true, passive: true, signal });
    for (const type of LayerEventsResources.bubbledEvents)
      this.layer.addEventListener(type, pass, { signal });
  }

  public stop(): void {
    this.listening.abort();
    this.focus.stop();
  }

  // Moves a pane between the page and the layer, without a word of the focus it loses on the way.
  public move(moving: () => void): void {
    this.focus.move(moving);
  }

  private pass(event: Event): void {
    const copy = this.copyOf(event);
    const path = event.composedPath();
    Object.defineProperties(copy, { target: { value: event.target }, composedPath: { value: () => path } });
    if (event.defaultPrevented)
      copy.preventDefault();
    if (!this.page.body.dispatchEvent(copy))
      event.preventDefault();
  }

  private copyOf(event: Event): Event {
    const type = event.type;
    if (LayerEventsResources.keyEvents.has(type))
      return new KeyboardEvent(type, event);
    if (LayerEventsResources.focusEvents.has(type))
      return new FocusEvent(type, event);
    if (LayerEventsResources.scrollEvents.has(type))
      return new Event(type, event);
    const copy = LayerEventsResources.mouseEvents.has(type) ? new MouseEvent(type, event) : new PointerEvent(type, event);
    const corner = this.corner();
    const x = copy.clientX - corner.left;
    const y = copy.clientY - corner.top;
    return Object.defineProperties(copy, { clientX: { value: x }, clientY: { value: y }, x: { value: x }, y: { value: y } });
  }
}
