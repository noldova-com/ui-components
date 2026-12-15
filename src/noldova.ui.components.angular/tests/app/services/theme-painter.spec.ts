/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ThemeMode } from "../../../src/app/enums/theme-mode";
import { ThemeException } from "../../../src/app/exceptions/theme.exception";
import { Theme } from "../../../src/app/models/theme";
import { ThemePainter } from "../../../src/app/services/theme-painter";
import { DefaultTheme } from "../../../src/app/models/default-theme";
import { DomResources } from "../../../src/dom-resources";
import { Resources } from "../../../src/resources";
import { FixtureTheme } from "../../../src/testing/models/fixture-theme";

describe("ThemePainter", () => {
  let element: HTMLElement;

  beforeEach(() => {
    element = document.createElement("div");
  });

  afterEach(() => {
    element.remove();
  });

  function variable(name: string): string {
    return element.style.getPropertyValue(name);
  }

  it("paints every color, look value and shape of the chosen theme and mode at once, before any frame", () => {
    const painter = new ThemePainter(DefaultTheme.theme);

    painter.paint(element, FixtureTheme.theme, ThemeMode.Dark);

    expect(element.style.getPropertyValue("color-scheme")).toBe("dark");
    expect(variable("--nol-window")).toBe("#2001A0");
    expect(variable("--nol-removed")).toBe("#2037A0");
    expect(variable("--nol-docking-preview")).toBe("#2038A0");
    expect(variable("--nol-docking-preview-border")).toBe("#2039A0");
    expect(variable("--nol-look-radius-large")).toBe("0.6rem");
    expect(variable("--nol-look-tooltip-padding")).toBe("0.25rem 0.625rem");
    expect(element.getAttribute("data-nol-tab-shape")).toBe("pill");
    expect(element.className).toBe("nol-theme-scope");

    painter.paint(element, FixtureTheme.theme, ThemeMode.Light);

    expect(element.style.getPropertyValue("color-scheme")).toBe("light");
    expect(variable("--nol-window")).toBe("#A00110");
  });

  it("paints the default theme's own colors in light and dark", () => {
    const painter = new ThemePainter(DefaultTheme.theme);

    painter.paint(element, DefaultTheme.theme, ThemeMode.Light);
    expect([variable("--nol-text"), variable("--nol-error"), variable("--nol-removed")]).toEqual(["#3B3B3B", "#A1260D", "#A1260D"]);

    painter.paint(element, DefaultTheme.theme, ThemeMode.Dark);
    expect([variable("--nol-text"), variable("--nol-error"), variable("--nol-removed")]).toEqual(["#BDBDBD", "#F48771", "#F48771"]);
  });

  it("paints no color or look value of the fixture theme equal to the default theme's, in light or dark", () => {
    const painter = new ThemePainter(DefaultTheme.theme);
    const fixture = document.createElement("div");
    const names = [...DomResources.colorTokens.map(t => t.variable), ...Resources.lookTokens.map(t => DomResources.formatPaintedLookVariable(t))];

    for (const mode of [ThemeMode.Light, ThemeMode.Dark]) {
      painter.paint(element, DefaultTheme.theme, mode);
      painter.paint(fixture, FixtureTheme.theme, mode);

      expect(names.filter(n => fixture.style.getPropertyValue(n) === variable(n))).toEqual([]);
    }
  });

  it("completes a partial theme with its fallback keys, then with the default theme, and ignores a shape the kit does not have", () => {
    const partial = new Theme(
      "fixture.partial",
      "Partial",
      new Map([["raised", "#123456"], ["error", "#ABCDEF"]]),
      new Map(),
      new Map([["radius-small", "0.5rem"]]),
      new Map([["tab", "underline"]]));

    new ThemePainter(DefaultTheme.theme).paint(element, partial, ThemeMode.Light);

    expect(variable("--nol-raised")).toBe("#123456");
    expect(variable("--nol-dialog")).toBe("#123456");
    expect(variable("--nol-removed")).toBe("#ABCDEF");
    expect(variable("--nol-text")).toBe("#3B3B3B");
    expect(variable("--nol-look-radius-small")).toBe("0.5rem");
    expect(variable("--nol-look-radius-large")).toBe("0.5rem");
    expect(variable("--nol-look-radius-medium")).toBe("0.375rem");
    expect(element.getAttribute("data-nol-tab-shape")).toBe("pill");
  });

  it("builds a settings item's padding from its inline token, so the item's sides take that token in every theme and in a theme that changes only it", () => {
    const painter = new ThemePainter(DefaultTheme.theme);
    const item = document.createElement("div");
    const inlineOnly = new Theme("fixture.inline", "Inline", new Map(), new Map(), new Map([["settings-item-padding-inline", "2rem"]]), new Map());
    item.style.padding = "var(--nol-settings-item-padding)";
    element.append(item);
    document.body.append(element);
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

    function sides(theme: Theme): number[] {
      painter.paint(element, theme, ThemeMode.Light);
      const style = getComputedStyle(item);
      return [style.paddingInlineStart, style.paddingInlineEnd, style.paddingBlockStart, style.paddingBlockEnd].map(t => Number.parseFloat(t) / rem);
    }

    expect(sides(DefaultTheme.theme)).toEqual([0.875, 0.875, 0.75, 1.125]);
    expect(sides(FixtureTheme.theme)).toEqual([1.125, 1.125, 1, 1.25]);
    expect(sides(inlineOnly)).toEqual([2, 2, 0.75, 1.125]);
  });

  it("paints a look the theme gives as a list of sizes, other than the default theme's, once more as given, and takes it away again", () => {
    const painter = new ThemePainter(DefaultTheme.theme);
    const lists = new Theme("fixture.lists", "Lists", new Map(), new Map(),
      new Map([["quick-input-padding", "calc(0.25rem + 1px)"], ["menu-padding", " 0.25rem 0.5rem "], ["tooltip-padding", "0.125rem 0.5rem"]]), new Map());

    painter.paint(element, lists, ThemeMode.Light);

    expect([variable("--nol-look-fixed-quick-input-padding"), variable("--nol-look-fixed-menu-padding"), variable("--nol-look-fixed-tooltip-padding")])
      .toEqual(["initial", "0.25rem 0.5rem", "initial"]);
    expect(variable("--nol-look-fixed-radius-small")).toBe("initial");

    painter.paint(element, DefaultTheme.theme, ThemeMode.Light);

    expect(variable("--nol-look-fixed-menu-padding")).toBe("initial");
  });

  it("paints a look the theme gives as one size, other than the default theme's, once more as given, and sets it to initial otherwise", () => {
    const painter = new ThemePainter(DefaultTheme.theme);
    const single = new Theme("fixture.single", "Single", new Map(), new Map(),
      new Map([["reference-card-padding", "8px"], ["quick-input-padding", "calc(0.25rem + 1px)"], ["menu-padding", "0.25rem 0.5rem"]]), new Map());

    painter.paint(element, single, ThemeMode.Light);

    expect(["reference-card-padding", "quick-input-padding", "menu-padding", "tooltip-padding"].map(t => variable(`--nol-look-single-${t}`)))
      .toEqual(["8px", "calc(0.25rem + 1px)", "initial", "initial"]);

    painter.paint(element, DefaultTheme.theme, ThemeMode.Light);

    expect(Resources.lookTokens.filter(t => variable(`--nol-look-single-${t}`) !== "initial" || variable(`--nol-look-fixed-${t}`) !== "initial")).toEqual([]);
  });

  it("paints a formula that reads the kit's sizes as they are outside a part that grows them, and leaves what else it reads as given", () => {
    const formulas = new Theme("fixture.formulas", "Formulas", new Map(), new Map(), new Map([
      ["row-gap", "calc(var( --nol-tab-inset, 2px) + var(--nol-line-panel))"],
      ["settings-item-padding", "1rem var(--nol-space-3) var(--nol-space-2)"],
      ["site-nav-text", "calc(var(--nol-text-message) + var(--fixture-size))"]
    ]), new Map());

    new ThemePainter(DefaultTheme.theme).paint(element, formulas, ThemeMode.Light);

    expect(variable("--nol-look-row-gap")).toBe("calc(var(--nol-look-tab-inset, 2px) + var(--nol-look-unscaled-line-panel))");
    expect(variable("--nol-look-formula-row-gap")).toBe("calc(var( --nol-tab-inset, 2px) + var(--nol-line-panel))");
    expect(variable("--nol-look-formula-site-nav-text")).toBe("initial");
    expect(variable("--nol-look-single-row-gap")).toBe(variable("--nol-look-row-gap"));
    expect(variable("--nol-look-fixed-settings-item-padding")).toBe("1rem var(--nol-look-space-3) var(--nol-look-space-2)");
    expect(variable("--nol-look-site-nav-text")).toBe("calc(var(--nol-text-message) + var(--fixture-size))");
  });

  it("erases everything it painted but the scope class, which then gives the parent's looks, and nothing else", () => {
    const painter = new ThemePainter(DefaultTheme.theme);
    element.style.setProperty("--other", "kept");
    element.setAttribute("data-other", "kept");
    painter.paint(element, FixtureTheme.theme, ThemeMode.Dark);

    painter.erase(element);

    expect([...element.style]).toEqual(["--other"]);
    expect(element.getAttributeNames().sort()).toEqual(["class", "data-other", "style"]);
    expect(element.className).toBe("nol-theme-scope");
  });

  it("leaves what it painted before whole when it refuses to paint a theme that lacks a value", () => {
    const painter = new ThemePainter(DefaultTheme.theme);
    painter.paint(element, FixtureTheme.theme, ThemeMode.Dark);
    const before = [[...element.style].map(t => [t, variable(t)]), element.getAttributeNames().map(t => [t, element.getAttribute(t)])];
    const withoutShapes = FixtureTheme.create(undefined, new Map());

    expect(() => new ThemePainter(withoutShapes).paint(element, withoutShapes, ThemeMode.Light)).toThrowError(ThemeException);
    expect([[...element.style].map(t => [t, variable(t)]), element.getAttributeNames().map(t => [t, element.getAttribute(t)])]).toEqual(before);
  });

  it("refuses to paint, naming the value, when even the default theme lacks it", () => {
    const empty = new Theme("fixture.empty", "Empty", new Map(), new Map(), new Map(), new Map());
    const withoutLook = FixtureTheme.create(new Map(), new Map([["tab", "pill"]]));
    const withoutShapes = FixtureTheme.create(undefined, new Map());

    expect(() => new ThemePainter(empty).paint(element, empty, ThemeMode.Light))
      .toThrowError(new ThemeException("The theme \"fixture.empty\" has no value for \"window\"."));
    expect(() => new ThemePainter(withoutLook).paint(element, withoutLook, ThemeMode.Dark))
      .toThrowError(new ThemeException("The theme \"fixture.contrast\" has no value for \"radius-hover\"."));
    expect(() => new ThemePainter(withoutShapes).paint(element, withoutShapes, ThemeMode.Light))
      .toThrowError(new ThemeException("The theme \"fixture.contrast\" has no value for \"tab\"."));
  });
});
