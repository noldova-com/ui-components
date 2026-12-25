/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { PageLookFixture } from "./page-look.fixture";

describe("PageLookFixture", () => {
  const ending = " changed or added, which every later spec file in this page would get. "
    + "Take it off before each test ends, as with AppearanceFixture.reset() in an afterEach.";
  let scope: object;

  beforeEach(() => {
    scope = {};
    PageLookFixture.record(scope);
  });

  afterEach(() => AppearanceFixture.reset());

  it("passes on a page whose look was applied and reset, and on one whose last style property and class were removed", () => {
    AppearanceFixture.apply();
    AppearanceFixture.reset();
    document.body.style.setProperty("--nol-row-gap", "1px");
    document.body.style.removeProperty("--nol-row-gap");
    document.body.classList.add("nol-type-scope");
    document.body.classList.remove("nol-type-scope");

    expect([document.body.getAttribute("style"), document.body.getAttribute("class")]).toEqual(["", ""]);
    expect(() => PageLookFixture.ensureOwn(scope)).not.toThrow();
  });

  it("fails naming the attributes a spec file left on the root and the body, and gives both their own back", () => {
    const lang = document.documentElement.getAttribute("lang");
    AppearanceFixture.apply();
    document.documentElement.setAttribute("data-nol-theme-mode", "Dark");
    document.documentElement.setAttribute("lang", "xx");
    document.body.classList.add("nol-type-scope");
    document.body.style.setProperty("--nol-type-scale", "2");

    expect(() => PageLookFixture.ensureOwn(scope)).toThrow(new Error("This spec file left the root's data-nol-tab-shape, the root's data-nol-theme-mode, the root's lang, the root's style, "
      + `the body's class, the body's style${ending}`));
    expect(["style", "data-nol-tab-shape", "data-nol-theme-mode"].filter(t => document.documentElement.hasAttribute(t))).toEqual([]);
    expect(document.documentElement.getAttribute("lang")).toBe(lang);
    expect(() => PageLookFixture.ensureOwn(scope)).not.toThrow();
  });

  it("fails naming the style sheets a spec file left, and takes only those off", () => {
    const own = [...document.querySelectorAll("style, link")];
    const style = document.head.appendChild(document.createElement("style"));
    style.textContent = "\n.nol-left {\n  margin: 0;\n}\n";
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "data:text/css,";
    document.body.append(link);
    const adopted = new CSSStyleSheet();
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, adopted];

    expect(() => PageLookFixture.ensureOwn(scope))
      .toThrow(new Error(`This spec file left the style sheet ".nol-left { margin: 0; }", the style sheet "data:text/css,", an adopted style sheet${ending}`));
    expect([...document.querySelectorAll("style, link")]).toEqual(own);
    expect(document.adoptedStyleSheets).not.toContain(adopted);
    expect(() => PageLookFixture.ensureOwn(scope)).not.toThrow();
  });

  it("keeps the look it recorded first, and fails on a page that has none recorded", () => {
    document.body.style.setProperty("--nol-row-gap", "1px");
    PageLookFixture.record(scope);

    expect(() => PageLookFixture.ensureOwn(scope)).toThrow(new Error(`This spec file left the body's style${ending}`));
    expect(() => PageLookFixture.ensureOwn({})).toThrow("The page's own look was never recorded; the shared page's setup file must run first.");
  });
});
