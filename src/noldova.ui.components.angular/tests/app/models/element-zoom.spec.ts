/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ElementZoom } from "../../../src/app/models/element-zoom";
import { CssZoomFixture } from "../../fixtures/css-zoom.fixture";
import { DomFixture } from "../../fixtures/dom.fixture";

describe("ElementZoom", () => {
  let host: HTMLElement;

  beforeEach(() => {
    host = document.createElement("div");
    host.innerHTML = "<div style=\"zoom: 1.5\"><p class=\"zoomed\" style=\"zoom: 2\">Zoomed</p></div><p class=\"plain\">Plain</p>";
    document.body.append(host);
  });

  afterEach(() => host.remove());

  const read = (): readonly number[] => [".zoomed", ".plain"].map(t => ElementZoom.of(DomFixture.one(host, t)));

  it("gives the zoom on an element and around it", () => {
    expect(read()).toEqual([3, 1]);
  });

  it("gives 1 in a browser without currentCSSZoom", () => {
    CssZoomFixture.withhold();

    expect(read()).toEqual([1, 1]);
  });
});
