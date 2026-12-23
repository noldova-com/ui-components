/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualLightPress } from "../../../src/app/models/virtual-light-press";
import { DomFixture } from "../../fixtures/dom.fixture";

describe("VirtualLightPress", () => {
  let area: HTMLElement;
  let press: AbortController;
  let clicks: number;

  function send(type: string, x: number, y: number): void {
    document.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y }));
  }

  function pressAt(x: number, y: number): void {
    new VirtualLightPress(document, new PointerEvent("pointerdown", { clientX: x, clientY: y }), press.signal);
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
