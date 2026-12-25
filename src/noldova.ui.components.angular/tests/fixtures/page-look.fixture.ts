/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

export class PageLookFixture {
  private static readonly OWN: symbol = Symbol.for("noldova.page-look");
  private static readonly LIST_ATTRIBUTES: readonly string[] = ["class", "style"];
  // A painted theme leaves this class on the root, where it draws nothing by itself: every rule that names it there names :root too.
  private static readonly SCOPE_CLASS: string = "nol-theme-scope";
  private static readonly SHEETS: string = "style, link[rel~='stylesheet']";
  private static readonly SHEET_START: number = 60;

  private readonly root: ReadonlyMap<string, string>;
  private readonly body: ReadonlyMap<string, string>;
  private readonly sheets: ReadonlySet<Element>;
  private readonly adopted: ReadonlySet<CSSStyleSheet>;

  private constructor() {
    this.root = PageLookFixture.read(document.documentElement);
    this.body = PageLookFixture.read(document.body);
    this.sheets = new Set(document.querySelectorAll(PageLookFixture.SHEETS));
    this.adopted = new Set(document.adoptedStyleSheets);
  }

  public static record(scope: object = globalThis): void {
    const store = scope as Record<symbol, PageLookFixture | undefined>;
    store[PageLookFixture.OWN] ??= new PageLookFixture();
  }

  public static ensureOwn(scope: object = globalThis): void {
    const own = (scope as Record<symbol, PageLookFixture | undefined>)[PageLookFixture.OWN];
    if (Object.isUndefined(own))
      throw new Error("The page's own look was never recorded; the shared page's setup file must run first.");
    const left = [...PageLookFixture.restore("the root's", document.documentElement, own.root), ...PageLookFixture.restore("the body's", document.body, own.body), ...own.takeSheetsOff()];
    if (left.length === 0)
      return;
    throw new Error(`This spec file left ${left.join(", ")} changed or added, which every later spec file in this page would get. `
      + "Take it off before each test ends, as with AppearanceFixture.reset() in an afterEach.");
  }

  private static read(element: Element): ReadonlyMap<string, string> {
    return new Map(element.getAttributeNames().map((t): [string, string] => [t, PageLookFixture.valueOf(element, t)]).filter(([name, value]) => value !== String.empty || !PageLookFixture.LIST_ATTRIBUTES.includes(name)));
  }

  private static valueOf(element: Element, name: string): string {
    const value = element.getAttribute(name) ?? String.empty;
    return name === "class" && element === document.documentElement ? value.split(/\s+/u).filter(t => t !== PageLookFixture.SCOPE_CLASS).join(" ") : value;
  }

  private static restore(owner: string, element: Element, own: ReadonlyMap<string, string>): readonly string[] {
    const now = PageLookFixture.read(element);
    const changed = [...new Set([...own.keys(), ...now.keys()])].filter(t => own.get(t) !== now.get(t)).sort();
    for (const name of changed) {
      const value = own.get(name);
      if (Object.isUndefined(value))
        element.removeAttribute(name);
      else
        element.setAttribute(name, value);
    }
    return changed.map(t => `${owner} ${t}`);
  }

  private takeSheetsOff(): readonly string[] {
    const sheets = [...document.querySelectorAll(PageLookFixture.SHEETS)].filter(t => !this.sheets.has(t));
    const adopted = document.adoptedStyleSheets.filter(t => !this.adopted.has(t));
    sheets.forEach(t => t.remove());
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter(t => this.adopted.has(t));
    return [...sheets.map(t => `the style sheet "${(t.getAttribute("href") ?? t.textContent).trim().replace(/\s+/gu, " ").slice(0, PageLookFixture.SHEET_START)}"`), ...adopted.map(() => "an adopted style sheet")];
  }
}
