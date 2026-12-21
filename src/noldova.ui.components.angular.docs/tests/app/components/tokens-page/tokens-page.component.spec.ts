/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TestBed } from "@angular/core/testing";
import { Router, provideRouter, withComponentInputBinding } from "@angular/router";
import { kitBaseStyles } from "@docs-generated/kit-base-styles.js";
import { DefaultTheme, ThemeMode } from "@noldova/ui.components.angular";
import { provideMarkdown } from "@noldova/ui.components.angular/markdown";
import type {} from "@vitest/browser-playwright";
import { cdp, userEvent } from "vitest/browser";

import { DomResources as KitDomResources } from "../../../../../noldova.ui.components.angular/src/dom-resources.js";
import { Resources as KitResources } from "../../../../../noldova.ui.components.angular/src/resources.js";
import { routes } from "../../../../src/app/app.routes.js";
import { DocsShellComponent } from "../../../../src/app/components/docs-shell/docs-shell.component.js";
import { DocsFixture } from "../../../fixtures/docs.fixture.js";
import { DomChangeFixture } from "../../../../../noldova.ui.components.angular/tests/fixtures/dom-change.fixture.js";

class ShownToken {
  public readonly name: string;
  public readonly light: string | undefined;
  public readonly dark: string | undefined;

  public constructor(name: string, light: string | undefined, dark: string | undefined) {
    this.name = name;
    this.light = light;
    this.dark = dark;
  }
}

describe("TokensPageComponent", () => {
  const renderAsync = async (url: string): Promise<HTMLElement> => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes, withComponentInputBinding()), provideMarkdown()] });
    const fixture = TestBed.createComponent(DocsShellComponent);
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
    return DocsFixture.host(fixture);
  };

  const heading = (host: HTMLElement): string | undefined => host.querySelector("main h1")?.textContent?.trim();

  const cellText = (row: HTMLElement, selector: string): string => DocsFixture.one(row, selector).textContent?.trim() ?? "";

  const span = (cell: HTMLElement): number => Number(cell.getAttribute("colspan") ?? 1);

  const shownToken = (row: HTMLElement): ShownToken => {
    const light = cellText(row, "td:nth-of-type(1)");
    return new ShownToken(cellText(row, "th"), light, span(DocsFixture.one(row, "td")) === 2 ? light : cellText(row, "td:nth-of-type(2)"));
  };

  const shownValues = (host: HTMLElement): ReadonlyMap<string, ShownToken> => {
    const values = new Map<string, ShownToken>();
    for (const row of DocsFixture.all(host, "main tbody tr")) {
      const token = shownToken(row);
      values.set(token.name, token);
    }
    return values;
  };

  const shownNames = (host: HTMLElement): readonly string[] => DocsFixture.all(host, "main tbody th").map(t => t.textContent?.trim() ?? "");

  const lookVariables = (): readonly string[] => KitResources.lookTokens.map(t => KitDomResources.formatLookVariable(t));

  const rulesOf = (sheet: CSSStyleSheet): readonly CSSRule[] =>
    [...sheet.cssRules].flatMap(t => t instanceof CSSImportRule && !Object.isNull(t.styleSheet) ? rulesOf(t.styleSheet) : [t]);

  const rootTokenNames = (): readonly string[] => [...document.styleSheets]
    .filter(t => Object.isNull(t.href) || new URL(t.href).origin === location.origin)
    .flatMap(t => rulesOf(t))
    .filter(t => t instanceof CSSStyleRule)
    .filter(t => t.selectorText.split(",").map(u => u.trim()).includes(":root"))
    .flatMap(t => [...t.style].filter(u => u.startsWith("--nol-") && !u.startsWith("--nol-docs-") && !u.startsWith("--nol-look-")));

  afterEach(() => DocsFixture.resetAsync());

  it("lists every token the kit's stylesheets define on the page's root, each once", async () => {
    const host = await renderAsync("/tokens");
    const names = shownNames(host);
    const defined = new Set(rootTokenNames());

    expect(defined.size).toBeGreaterThan(KitDomResources.colorTokens.length + KitResources.lookTokens.length);
    expect(new Set(names).size).toBe(names.length);
    expect([...names].sort()).toEqual([...defined].sort());
  });

  it("shows each color token's value in the default theme's Light and Dark modes", async () => {
    const host = await renderAsync("/tokens");
    const shown = shownValues(host);
    const theme = DefaultTheme.theme;

    expect(KitDomResources.colorTokens.map(t => shown.get(t.variable)))
      .toEqual(KitDomResources.colorTokens.map(t => new ShownToken(t.variable, t.resolve(theme, ThemeMode.Light), t.resolve(theme, ThemeMode.Dark))));
  });

  it("shows each look token's value from the default theme in both modes", async () => {
    const host = await renderAsync("/tokens");
    const shown = shownValues(host);
    const theme = DefaultTheme.theme;

    expect(lookVariables().map(t => shown.get(t)))
      .toEqual(KitResources.lookTokens.map(t => new ShownToken(KitDomResources.formatLookVariable(t), theme.readLook(t), theme.readLook(t))));
  });

  it("shows each token of the kit's base styles with the value its declaration gives, in both modes", async () => {
    const host = await renderAsync("/tokens");
    const themed = new Set([...KitDomResources.colorTokens.map(t => t.variable), ...lookVariables()]);
    const base = [...shownValues(host).values()].filter(t => !themed.has(t.name));

    expect(base.map(t => t.name)).toEqual(expect.arrayContaining(["--nol-font-sans", "--nol-text-panel", "--nol-line-panel", "--nol-weight-emphasis", "--nol-text-tab"]));
    expect(base.filter(t => t.light !== t.dark || !kitBaseStyles.includes(`${t.name}: ${t.light ?? ""};`)).map(t => t.name)).toEqual([]);
  });

  it("shows a value the two modes share once, in one cell across both columns, and a value that changes in a cell for each mode", async () => {
    const host = await renderAsync("/tokens");
    const rows = DocsFixture.all(host, "main tbody tr");
    const shape = (row: HTMLElement): readonly number[] => DocsFixture.all(row, "td").map(span);
    const shared = rows.filter(t => DocsFixture.all(t, "td").length === 1);
    const changing = rows.filter(t => DocsFixture.all(t, "td").length === 2);

    expect(shared.length).toBeGreaterThan(0);
    expect(changing.length).toBeGreaterThan(0);
    expect(shared.length + changing.length).toBe(rows.length);
    expect(new Set(shared.map(t => shape(t).join()))).toEqual(new Set(["2"]));
    expect(changing.filter(t => cellText(t, "td:nth-of-type(1)") === cellText(t, "td:nth-of-type(2)")).map(t => cellText(t, "th"))).toEqual([]);
  });

  it("stacks a token table that doesn't fit a phone, naming each value's mode before it, and a shared value's as both", async () => {
    await DocsFixture.viewAsync(DocsFixture.PHONE_WIDTH, DocsFixture.PHONE_HEIGHT);
    const host = await renderAsync("/tokens");
    await DomChangeFixture.untilAsync(() => expect(DocsFixture.all(host, "main .nol-docs-stacked").length).toBeGreaterThan(0));
    const rows = DocsFixture.all(host, "main .nol-docs-stacked tbody tr");
    const labels = (row: HTMLElement): readonly (string | null)[] => DocsFixture.all(row, "td").map(t => t.getAttribute("data-label"));

    expect(rows.length).toBeGreaterThan(0);
    expect(rows.filter(t => labels(t).join() !== (DocsFixture.all(t, "td").length === 1 ? "Light and Dark" : "Light,Dark")).map(t => cellText(t, "th"))).toEqual([]);
  });

  it("groups the tokens into tables named by their sections", async () => {
    const host = await renderAsync("/tokens");
    const sections = DocsFixture.all(host, "main .nol-docs-section");
    const titles = sections.map(t => t.querySelector("h2")?.textContent?.trim());

    expect(titles).toEqual(["Colors", "Text roles and fonts", "Spacing", "Radius", "Shadows", "Metrics", "Motion", "Built from other tokens"]);
    expect(sections.map(t => DocsFixture.one(t, "table").getAttribute("aria-label"))).toEqual(titles);
    expect(DocsFixture.byText(host, "main h2", "Spacing").closest("section")?.textContent).toContain("--nol-space-4");
    expect(DocsFixture.byText(host, "main h2", "Radius").closest("section")?.textContent).toContain("--nol-radius-small");
    expect(DocsFixture.byText(host, "main h2", "Motion").closest("section")?.textContent).toContain("--nol-motion-pulse");
    expect(DocsFixture.byText(host, "main h2", "Text roles and fonts").closest("section")?.textContent).toContain("--nol-text-heading");
  });

  it("shows under the text roles a live example of one sample at the interface size and in a part grown by its scale, with its code", async () => {
    const host = await renderAsync("/tokens");
    const section = DocsFixture.byText(host, "main h2", "Text roles and fonts").closest("section");
    if (Object.isNull(section))
      throw new TypeError("The text roles heading is outside a section.");
    const samples = DocsFixture.all(section, ".nol-docs-example-preview .sample");
    const fontSizes = (selector: string): readonly number[] => samples.map(t => Number.parseFloat(getComputedStyle(DocsFixture.one(t, selector)).fontSize));
    const [plainText, scaledText] = fontSizes(".text");
    const [plainCode, scaledCode] = fontSizes("code");
    const [plainButton, scaledButton] = fontSizes("button");

    expect(samples.map(t => t.classList.contains("nol-type-scope"))).toEqual([false, true]);
    expect(Number(scaledText)).toBeCloseTo(1.5 * Number(plainText), 1);
    expect(Number(scaledCode)).toBeCloseTo(1.5 * Number(plainCode), 1);
    expect(Number(scaledButton)).toBeCloseTo(1.5 * Number(plainButton), 1);
    expect(DocsFixture.all(section, ".nol-docs-example-code").length).toBeGreaterThan(0);
    expect(DocsFixture.all(host, "main .nol-docs-example").length).toBe(1);
  });

  it("paints a swatch of each color's value in each mode, inside its cell, and none for other tokens", async () => {
    const host = await renderAsync("/tokens");
    const colors = DocsFixture.byText(host, "main h2", "Colors").closest("section");
    if (Object.isNull(colors))
      throw new TypeError("The Colors heading is outside a section.");
    const cells = DocsFixture.all(colors, "tbody td");
    const swatches = DocsFixture.all(colors, ".nol-docs-token-swatch");
    const misplaced = cells.filter(t => {
      const swatch = DocsFixture.one(t, ".nol-docs-token-swatch").getBoundingClientRect();
      const cell = t.getBoundingClientRect();
      return swatch.width <= 0 || swatch.height <= 0 || swatch.left < cell.left || swatch.right > cell.right;
    });

    expect(swatches.length).toBe(cells.length);
    expect(misplaced).toEqual([]);
    expect(DocsFixture.all(host, "main .nol-docs-token-swatch").length).toBe(swatches.length);
  });

  it("keeps each swatch's color, outlined in the system text color, under forced colors", async () => {
    const host = await renderAsync("/tokens");
    const swatches = DocsFixture.all(host, "main .nol-docs-token-swatch");
    const painted = swatches.map(t => getComputedStyle(t).backgroundColor);
    const forcedAsync = (value: string): Promise<unknown> => cdp().send("Emulation.setEmulatedMedia", { features: [{ name: "forced-colors", value }] });
    await forcedAsync("active");
    try {
      const probe = host.appendChild(document.createElement("span"));
      probe.style.color = "CanvasText";
      const text = getComputedStyle(probe).color;
      probe.remove();

      expect(swatches.length).toBeGreaterThan(0);
      expect(swatches.map(t => getComputedStyle(t).backgroundColor)).toEqual(painted);
      expect(new Set(swatches.map(t => getComputedStyle(t).borderTopColor))).toEqual(new Set([text]));
    } finally {
      await forcedAsync("none");
    }
  });

  describe.each([
    ["Light", "light", DocsFixture.DESKTOP_WIDTH, DocsFixture.DESKTOP_HEIGHT],
    ["Dark", "dark", DocsFixture.DESKTOP_WIDTH, DocsFixture.DESKTOP_HEIGHT],
    ["Light", "light", DocsFixture.PHONE_WIDTH, DocsFixture.PHONE_HEIGHT],
    ["Dark", "dark", DocsFixture.PHONE_WIDTH, DocsFixture.PHONE_HEIGHT]
  ])("in the %s mode, a %s color scheme, at %ipx wide", (mode, scheme, width, height) => {
    it("keeps every token table and its holder inside the page's width", async () => {
      DocsFixture.setMode(mode);
      await DocsFixture.viewAsync(width, height);
      const host = await renderAsync("/tokens");
      const edge = document.documentElement.clientWidth;

      expect(getComputedStyle(document.documentElement).colorScheme).toBe(scheme);
      expect(window.innerWidth).toBe(width);
      expect(DocsFixture.overflowWidth()).toBe(0);
      expect(DocsFixture.one(host, "main").getBoundingClientRect().right).toBeLessThanOrEqual(edge);
      expect(DocsFixture.all(host, "main .nol-docs-section, main .nol-docs-table-holder").filter(t => t.getBoundingClientRect().right > edge)).toEqual([]);
    });

    it("keeps every token's name on one line", async () => {
      DocsFixture.setMode(mode);
      await DocsFixture.viewAsync(width, height);
      const host = await renderAsync("/tokens");
      const names = DocsFixture.all(host, "main tbody th code");

      expect(names.length).toBeGreaterThan(0);
      expect(names.filter(t => t.getClientRects().length !== 1).map(t => t.textContent)).toEqual([]);
    });
  });

  it("is reached from the menu, which marks its link current", async () => {
    const host = await renderAsync("/");
    const nav = DocsFixture.one(host, "nav");

    await userEvent.click(DocsFixture.byText(nav, "a", "Theme tokens"));

    await DomChangeFixture.untilAsync(() => expect(heading(host)).toBe("Theme tokens"));
    expect(DocsFixture.byText(nav, "a", "Theme tokens").getAttribute("aria-current")).toBe("page");
    expect(DocsFixture.byText(nav, "a", "Getting started").getAttribute("aria-current")).toBeNull();
  });

  it("is reached from a search for its title", async () => {
    const host = await renderAsync("/");

    await userEvent.fill(DocsFixture.one(host, "input[type=search]"), "tokens");
    await DomChangeFixture.untilAsync(() => expect(DocsFixture.all(host, ".nol-docs-search-result").map(t => t.textContent?.trim())).toContain("Theme tokens"));
    await userEvent.click(DocsFixture.byText(host, ".nol-docs-search-result", "Theme tokens"));

    await DomChangeFixture.untilAsync(() => expect(heading(host)).toBe("Theme tokens"));
  });
});
