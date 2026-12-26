/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { LayerFocus } from "../../../src/app/services/layer-focus";
import { FrameOverlayLayerFixture } from "../../fixtures/frame-overlay-layer.fixture";
import { TestTimeSource } from "../../fixtures/test-time-source";
import { TwoWindowsFixture } from "../../fixtures/two-windows.fixture";

describe("LayerFocus", () => {
  let layer: Document;
  let time: TestTimeSource;
  let focus: LayerFocus;
  let windows: TwoWindowsFixture;
  let field: HTMLInputElement;
  let row: HTMLButtonElement;
  let heard: string[];

  beforeEach(() => {
    layer = new FrameOverlayLayerFixture().document;
    time = new TestTimeSource();
    windows = new TwoWindowsFixture(document, layer);
    field = document.body.appendChild(document.createElement("input"));
    row = layer.body.appendChild(layer.createElement("button"));
    heard = [];
    for (const element of [field, row])
      for (const type of ["blur", "focusout"])
        element.addEventListener(type, () => heard.push(`${element === field ? "field" : "row"} ${type}`));
    focus = new LayerFocus(layer, document, time);
    focus.start();
  });

  afterEach(() => {
    focus.stop();
    field.remove();
    vi.restoreAllMocks();
  });

  it("keeps the page's field from hearing that the layer has the keyboard", () => {
    windows.give(layer);
    TwoWindowsFixture.lose(field);
    time.advance(100);

    expect(heard).toEqual([]);
  });

  it("tells a loss late, once, when neither window has the keyboard", () => {
    windows.give(null);
    TwoWindowsFixture.lose(field);
    time.advance(99);
    expect(heard).toEqual([]);

    time.advance(1);
    expect([heard, time.timerCount]).toEqual([["field blur", "field focusout"], 0]);
  });

  it("tells the layer's row when the keyboard went to the page, and not when it came back to the row", () => {
    windows.give(document);
    TwoWindowsFixture.lose(row);
    time.advance(100);
    expect(heard).toEqual(["row blur", "row focusout"]);

    windows.give(null);
    TwoWindowsFixture.lose(row);
    row.focus();
    windows.give(layer);
    time.advance(100);
    expect(heard.length).toBe(2);

    windows.give(null);
    row.blur();
    windows.give(layer);
    time.advance(100);
    expect(heard.length).toBe(4);
  });

  it("tells a loss inside a window at once, and one to another element", () => {
    windows.give(document);
    TwoWindowsFixture.lose(field);
    windows.give(null);
    field.dispatchEvent(new FocusEvent("blur", { relatedTarget: document.body }));
    window.dispatchEvent(new FocusEvent("blur"));

    expect([heard, time.timerCount]).toEqual([["field blur", "field focusout", "field blur"], 0]);
  });

  it("says nothing of what a move takes the focus from, also when the move fails", () => {
    windows.give(document);
    focus.move(() => TwoWindowsFixture.lose(field));
    expect([heard, time.timerCount]).toEqual([[], 0]);

    expect(() => focus.move(() => {
      throw new Error("moved");
    })).toThrow("moved");
    TwoWindowsFixture.lose(field);
    expect(heard.length).toBe(2);
  });

  it("leaves a loss that another window's element is told of in this one alone", () => {
    windows.give(null);
    const copy = new FocusEvent("blur");
    Object.defineProperty(copy, "target", { value: row });
    let copies = 0;
    field.addEventListener("blur", () => copies++);
    field.dispatchEvent(copy);

    expect([copies, time.timerCount]).toEqual([1, 0]);
  });

  it("tells a held loss after it stops, once the keyboard had the time to come back", () => {
    windows.give(null);
    TwoWindowsFixture.lose(field);
    time.advance(60);
    focus.stop();
    time.advance(99);
    expect(heard).toEqual([]);

    time.advance(1);
    expect([heard, time.timerCount]).toEqual([["field blur", "field focusout"], 0]);
  });

  it("says nothing of a held loss when the keyboard came back after it stopped", () => {
    windows.give(null);
    TwoWindowsFixture.lose(field);
    focus.stop();
    field.focus();
    windows.give(document);
    time.advance(100);

    expect([heard, time.timerCount]).toEqual([[], 0]);
  });

  it("holds nothing once it stopped, and starts without a layer's window", () => {
    windows.give(null);
    focus.stop();
    TwoWindowsFixture.lose(field);
    expect([heard, time.timerCount]).toEqual([["field blur", "field focusout"], 0]);

    const other = new LayerFocus(new Document(), document, time);
    other.start();
    other.stop();
  });
});
