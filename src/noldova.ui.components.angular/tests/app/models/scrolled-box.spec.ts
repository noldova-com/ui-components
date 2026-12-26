/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ScrolledBox } from "../../../src/app/models/scrolled-box";

describe("ScrolledBox", () => {
  let element: HTMLElement;

  beforeEach(() => {
    element = document.body.appendChild(document.createElement("div"));
    element.style.cssText = "width: 100px; height: 80px; overflow: auto;";
    element.append(document.createElement("div"));
    element.querySelector("div")?.style.setProperty("width", "300px");
    element.querySelector("div")?.style.setProperty("height", "400px");
    element.scrollTo(10, 20);
  });

  afterEach(() => element.remove());

  it("keeps the element's size from when it was made", () => {
    const box = new ScrolledBox(element);
    element.style.width = "50px";
    element.style.height = "40px";

    expect([box.element, box.width, box.height]).toEqual([element, 100, 80]);
  });

  it("tells whether the element was scrolled since, down or sideways", () => {
    const box = new ScrolledBox(element);
    const seen = [box.hasScrolled()];
    element.scrollTop = 21;
    seen.push(box.hasScrolled());
    element.scrollTop = 20;
    seen.push(box.hasScrolled());
    element.scrollLeft = 11;
    seen.push(box.hasScrolled());

    expect(seen).toEqual([false, true, false, true]);
  });

  it("scrolls the element back to where it was", () => {
    const box = new ScrolledBox(element);
    element.scrollTo(0, 0);
    box.restore();

    expect([element.scrollLeft, element.scrollTop]).toEqual([10, 20]);
  });
});
