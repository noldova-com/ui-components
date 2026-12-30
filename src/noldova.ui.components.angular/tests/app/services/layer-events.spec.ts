/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { LayerEvents } from "../../../src/app/services/layer-events";
import { FrameOverlayLayerFixture } from "../../fixtures/frame-overlay-layer.fixture";
import { TestTimeSource } from "../../fixtures/test-time-source";
import { TwoWindowsFixture } from "../../fixtures/two-windows.fixture";

describe("LayerEvents", () => {
  let layer: Document;
  let view: Window & typeof globalThis;
  let button: HTMLButtonElement;
  let events: LayerEvents;
  let heard: Event[];
  let listening: AbortController;

  beforeEach(() => {
    layer = new FrameOverlayLayerFixture().document;
    if (layer.defaultView === null)
      throw new Error("The layer has no window.");
    view = layer.defaultView;
    button = layer.body.appendChild(layer.createElement("button"));
    heard = [];
    listening = new AbortController();
    events = new LayerEvents(layer, document, () => new DOMRect(-24, -30, 0, 0), new TestTimeSource());
    events.start();
  });

  afterEach(() => {
    events.stop();
    listening.abort();
    vi.restoreAllMocks();
  });

  function hear(...types: readonly string[]): void {
    for (const type of types)
      window.addEventListener(type, event => heard.push(event), { capture: true, signal: listening.signal });
  }

  it("tells the page of a press with its element, its path, its keys and its place in the window", () => {
    hear("pointerdown", "mousedown", "click", "auxclick", "contextmenu", "pointerover", "pointermove");
    const init = { bubbles: true, cancelable: true, clientX: 10, clientY: 20, button: 2, ctrlKey: true };
    for (const type of ["pointerdown", "click", "auxclick", "contextmenu", "pointerover", "pointermove"])
      button.dispatchEvent(new view.PointerEvent(type, init));
    button.dispatchEvent(new view.MouseEvent("mousedown", init));

    expect(heard.map(t => t.type)).toEqual(["pointerdown", "click", "auxclick", "contextmenu", "pointerover", "pointermove", "mousedown"]);
    for (const event of heard) {
      expect(event).toBeInstanceOf(MouseEvent);
      expect(event).toMatchObject({ clientX: 34, clientY: 50, x: 34, y: 50, button: 2, ctrlKey: true });
      expect(event.target).toBe(button);
      expect(event.composedPath()[0]).toBe(button);
    }
  });

  it("tells the page of a key after the layer's own elements have had it, prevented or not", () => {
    hear("keydown");
    button.addEventListener("keydown", event => {
      if (event.key === "a")
        event.preventDefault();
    });
    for (const key of ["a", "b"])
      button.dispatchEvent(new view.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

    expect(heard.map(t => t.defaultPrevented)).toEqual([true, false]);
    expect(heard[1]).toMatchObject({ key: "b" });
  });

  it("stops the layer's own event when the page prevents it", () => {
    window.addEventListener("keydown", event => event.preventDefault(), { signal: listening.signal });
    const key = new view.KeyboardEvent("keydown", { key: "a", bubbles: true, cancelable: true });
    button.dispatchEvent(key);

    expect(key.defaultPrevented).toBe(true);
  });

  it("tells the page of the focus and of a scroll", () => {
    hear("focus", "blur", "focusin", "scroll");
    new TwoWindowsFixture(document, layer).give(layer);
    const other = layer.body.appendChild(layer.createElement("button"));
    button.dispatchEvent(new view.FocusEvent("focus", { relatedTarget: other }));
    button.dispatchEvent(new view.FocusEvent("focusin", { bubbles: true }));
    button.dispatchEvent(new view.FocusEvent("blur"));
    button.dispatchEvent(new view.Event("scroll"));

    expect(heard.map(t => t.type)).toEqual(["focus", "focusin", "blur", "scroll"]);
    expect(heard.every(t => t.target === button)).toBe(true);
    expect((heard[0] instanceof FocusEvent ? heard[0].relatedTarget : null)).toBe(other);
  });

  it("tells nothing once stopped", () => {
    hear("click");
    events.stop();
    button.click();

    expect(heard).toEqual([]);
  });
});
