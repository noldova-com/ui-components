/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { userEvent } from "vitest/browser";

import { VirtualLightPress } from "../../../src/app/models/virtual-light-press";
import { DomFixture } from "../../fixtures/dom.fixture";

describe("VirtualLightPress", () => {
  let area: HTMLElement;
  let press: AbortController;
  let clicks: number;

  function send(type: string, x: number, y: number, more: PointerEventInit = {}): void {
    document.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, ...more }));
  }

  function pressAt(x: number, y: number, button: number = 0): void {
    new VirtualLightPress(document, new PointerEvent("pointerdown", { clientX: x, clientY: y, button }), press.signal);
  }

  beforeEach(() => {
    press = new AbortController();
    clicks = 0;
    area = document.body.appendChild(document.createElement("div"));
    area.style.cssText = "position: fixed; inset: 0 auto auto 0; z-index: 1000; font: 16px monospace;";
    area.innerHTML = "<button type=\"button\" style=\"display: block; width: 100px; height: 20px\">Open</button><p style=\"margin: 0\">Count the books</p>";
    DomFixture.one(area, "button").addEventListener("click", () => clicks++);
    DomFixture.selection().removeAllRanges();
  });

  afterEach(() => {
    press.abort();
    DomFixture.selection().removeAllRanges();
    area.remove();
    vi.restoreAllMocks();
  });

  it("clicks the control under it once when the pointer is released within 4px, and none further away, outside the page or once the press is over", () => {
    pressAt(50, 10);
    send("pointerup", 53, 10);
    send("pointerup", 50, 10);
    const near = clicks;
    pressAt(50, 10);
    send("pointerup", 54, 10);
    pressAt(1, 1);
    send("pointerup", -1, -1);
    pressAt(50, 10);
    press.abort();
    send("pointerup", 50, 10);

    expect([near, clicks]).toEqual([1, 1]);
  });

  it("sends the click to what is under the pointer, with its place, button and keys, through the page", () => {
    const got: string[] = [];
    const note = (event: Event): void => {
      if (event instanceof PointerEvent && event.target instanceof Element)
        got.push([event.type, event.target.localName, event.button, event.detail, event.clientX, event.clientY, event.cancelable, event.composed,
          [event.ctrlKey, event.shiftKey, event.altKey, event.metaKey].map(Number).join("")].join(" "));
    };
    area.addEventListener("click", note);
    area.addEventListener("auxclick", note);
    pressAt(50, 10);
    send("pointerup", 50, 10, { ctrlKey: true, shiftKey: true });
    pressAt(10, 30);
    send("pointerup", 11, 30, { altKey: true, metaKey: true });
    pressAt(50, 10, 1);
    send("pointerup", 50, 10, { button: 1 });

    expect(got).toEqual(["click button 0 1 50 10 true true 1100", "click p 0 1 11 30 true true 0011", "auxclick button 1 1 50 10 true true 0000"]);
  });

  it("clicks nothing when the press opened a menu, and selects nothing while the middle button is held", () => {
    pressAt(50, 10);
    document.dispatchEvent(new MouseEvent("contextmenu"));
    send("pointerup", 50, 10, { ctrlKey: true });
    press.abort();
    press = new AbortController();
    const { left, right, top, height } = DomFixture.one(area, "p").getBoundingClientRect();
    pressAt(left, top + height / 2, 1);
    send("pointermove", right - 1, top + height / 2);

    expect([clicks, DomFixture.selection().toString()]).toEqual([0, ""]);
  });

  it("selects from the press to the pointer once it moved 4px, and nothing in a page without a selection", () => {
    const { left, right, top, height } = DomFixture.one(area, "p").getBoundingClientRect();
    pressAt(left, top + height / 2);
    send("pointermove", left + 3, top + height / 2);
    const still = DomFixture.selection().toString();
    vi.spyOn(document, "getSelection").mockReturnValue(null);
    send("pointermove", right - 1, top + height / 2);
    vi.restoreAllMocks();
    const without = DomFixture.selection().toString();
    send("pointermove", right - 1, top + height / 2);

    expect([still, without, DomFixture.selection().toString()]).toEqual(["", "", "Count the books"]);
  });

  it("keeps the browser from dragging the text it selected, until the press is over", () => {
    const paragraph = DomFixture.one(area, "p");
    const isStopped = (target: Node): boolean => !target.dispatchEvent(new DragEvent("dragstart", { bubbles: true, cancelable: true }));
    pressAt(10, 30);
    const during = [paragraph, DomFixture.firstTextOf(paragraph)].map(t => isStopped(t));
    press.abort();

    expect([...during, isStopped(paragraph)]).toEqual([true, true, false]);
  });

  it.each(["a", "img", "div"])("leaves the drag of a row's own <%s> to the browser", async tag => {
    area.innerHTML = "<a href=\"#books\">Count the books</a>"
      + "<img alt=\"\" src=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='30' height='15'/%3E\" "
      + "style=\"display: block; width: 100px; height: 20px\"><div draggable=\"true\">Move the books</div><p>Drop them here</p>";
    const drags: DragEvent[] = [];
    area.addEventListener("pointerdown", t => void new VirtualLightPress(document, t, press.signal), { once: true });
    document.addEventListener("dragstart", t => drags.push(t), { signal: press.signal });
    const dragged = DomFixture.one(area, tag);
    await userEvent.dragAndDrop(dragged, DomFixture.one(area, "p"),
      { force: true, steps: 6, sourcePosition: { x: 10, y: 8 }, targetPosition: { x: 60, y: 8 } });

    expect(drags.map(t => t.target)).toEqual([dragged]);
    expect(drags.map(t => t.defaultPrevented)).toEqual([false]);
  });

  it("selects nothing when the press or the pointer is over no text", () => {
    const find = vi.spyOn(document, "caretPositionFromPoint").mockReturnValue(null);
    pressAt(10, 30);
    send("pointermove", 90, 30);
    find.mockRestore();
    pressAt(10, 30);
    vi.spyOn(document, "caretPositionFromPoint").mockReturnValue(null);
    send("pointermove", 90, 30);

    expect(DomFixture.selection().toString()).toBe("");
  });
});
