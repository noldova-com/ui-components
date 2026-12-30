/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { DomType } from "../../../src/app/models/dom-type";
import { FrameOverlayLayerFixture } from "../../fixtures/frame-overlay-layer.fixture";

describe("DomType", () => {
  it("knows the nodes, elements and events of any window", () => {
    const layer = new FrameOverlayLayerFixture().document;
    const view = layer.defaultView as Window & typeof globalThis;
    const values = [layer, layer.createTextNode("a"), layer.createElement("input"), new view.KeyboardEvent("keydown"), new view.PointerEvent("click")];
    const own = [document, document.createTextNode("a"), document.createElement("input"), new KeyboardEvent("keydown"), new PointerEvent("click")];
    const kinds = (t: unknown): readonly boolean[] => [Document, Node, Text, Element, HTMLInputElement, HTMLButtonElement, KeyboardEvent, MouseEvent, InputEvent].map(kind => DomType.is<unknown>(t, kind));

    const expected = [[true, true], [false, true, true], [false, true, false, true, true], [false, false, false, false, false, false, true], [false, false, false, false, false, false, false, true]]
      .map(t => Array.from({ length: 9 }, (_, index) => t[index] ?? false));
    expect(values.map(kinds)).toEqual(expected);
    expect(own.map(kinds)).toEqual(expected);
  });

  it("knows none in a window, in nothing and in what is no object", () => {
    expect([window, null, undefined, "div"].map(t => DomType.is(t, Node))).toEqual([false, false, false, false]);
  });
});
