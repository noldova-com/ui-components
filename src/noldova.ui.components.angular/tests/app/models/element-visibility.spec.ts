/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ElementVisibility } from "../../../src/app/models/element-visibility";

describe("ElementVisibility", () => {
  let host: HTMLElement;

  beforeEach(() => {
    host = document.createElement("div");
    host.innerHTML = "<p class=\"shown\">Shown</p><p class=\"none\" style=\"display: none\">None</p>"
      + "<div style=\"display: none\"><p class=\"inside\">Inside</p></div><p class=\"hidden\" style=\"visibility: hidden\">Hidden</p>"
      + "<p class=\"collapsed\" style=\"visibility: collapse\">Collapsed</p>"
      + "<div style=\"content-visibility: hidden\"><p class=\"skipped\">Skipped</p></div><div class=\"found\" hidden=\"until-found\"><p class=\"until\">Until</p></div>"
      + "<details><summary class=\"summary\">Summary</summary><p class=\"closed\">Closed</p></details>";
    document.body.append(host);
  });

  afterEach(() => host.remove());

  const read = (selector: string, isVisibilityAsked: boolean): boolean => {
    const element = host.querySelector(selector);
    if (element === null)
      throw new Error(`${selector} isn't in the host.`);
    return ElementVisibility.isDrawn(element, isVisibilityAsked);
  };

  it("answers as checkVisibility does, with and without the visibility property", () => {
    const selectors = [".shown", ".none", ".inside", ".hidden", ".collapsed", ".skipped", ".found", ".until", ".summary", ".closed"];

    expect(selectors.map(t => [read(t, false), read(t, true)])).toEqual(selectors.map(t => {
      const element = host.querySelector(t);
      return [element?.checkVisibility(), element?.checkVisibility({ visibilityProperty: true })];
    }));
    expect(selectors.map(t => [read(t, false), read(t, true)])).toEqual([[true, true], [false, false], [false, false], [true, false], [true, false], [false, false], [true, true], [false, false], [true, true],
      [false, false]]);
  });

  it("reads past a shadow root to its host, as checkVisibility does", () => {
    const shown = document.createElement("div");
    const skipping = document.createElement("div");
    skipping.style.setProperty("content-visibility", "hidden");
    host.append(shown, skipping);
    const inside = [shown, skipping].map(t => {
      const element = document.createElement("p");
      element.textContent = "Inside";
      t.attachShadow({ mode: "open" }).append(element);
      return element;
    });

    expect(inside.map(t => [ElementVisibility.isDrawn(t), t.checkVisibility()])).toEqual([[true, true], [false, false]]);
  });

  it("calls no checkVisibility, which Safari before 17.4 lacks", () => {
    const check = vi.spyOn(Element.prototype, "checkVisibility").mockImplementation(() => {
      throw new TypeError("checkVisibility is not a function");
    });
    try {
      expect([read(".shown", true), read(".hidden", true), read(".none", false)]).toEqual([true, false, false]);
      expect(check).not.toHaveBeenCalled();
    } finally {
      check.mockRestore();
    }
  });
});
