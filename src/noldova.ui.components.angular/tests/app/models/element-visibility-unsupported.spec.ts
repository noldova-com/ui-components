/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ElementVisibility } from "../../../src/app/models/element-visibility";
import { DomFixture } from "../../fixtures/dom.fixture";

describe("ElementVisibility without checkVisibility", () => {
  let host: HTMLElement;

  beforeEach(() => {
    host = document.createElement("div");
    host.innerHTML = "<p class=\"shown\">Shown</p><p class=\"none\" style=\"display: none\">None</p><p class=\"hidden\" style=\"visibility: hidden\">Hidden</p>";
    document.body.append(host);
  });

  afterEach(() => {
    host.remove();
    vi.restoreAllMocks();
  });

  const read = (selector: string, isVisibilityAsked: boolean): boolean => {
    return ElementVisibility.isDrawn(DomFixture.oneOf(host, selector, Element), isVisibilityAsked);
  };

  it("calls no checkVisibility, which Safari before 17.4 lacks", () => {
    const check = vi.spyOn(Element.prototype, "checkVisibility").mockImplementation(() => {
      throw new TypeError("checkVisibility is not a function");
    });

    expect([read(".shown", true), read(".hidden", true), read(".none", false)]).toEqual([true, false, false]);
    expect(check).not.toHaveBeenCalled();
  });
});
