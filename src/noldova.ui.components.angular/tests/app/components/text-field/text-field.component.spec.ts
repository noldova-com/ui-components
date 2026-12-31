/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, input } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { TextFieldComponent } from "../../../../src/app/components/text-field/text-field.component";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { ComponentStyleFixture } from "../../../fixtures/component-style.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";

@Component({
  imports: [TextFieldComponent],
  template: `
    <input class="search" nol-text-field type="search" aria-label="Search settings" placeholder="Search settings" />
    <input class="size" nol-text-field type="number" aria-label="Panel size" min="12" max="18" disabled />
    <input class="name" nol-text-field aria-label="Name" value="Ada" disabled />
    <input class="ratio" nol-text-field type="number" aria-label="Ratio" aria-invalid="true" />
    <textarea class="role" nol-text-field rows="4" aria-label="Role" placeholder="What this teammate does"></textarea>
    <textarea class="brief" nol-text-field rows="4" aria-label="Brief" disabled></textarea>
    <textarea class="notes" nol-text-field rows="4" aria-label="Notes" aria-invalid="true" [value]="notes()"></textarea>
    <input class="quiet" nol-text-field [quiet]="true" type="search" aria-label="Search the docs" placeholder="Search the docs" />
    <input class="quiet-invalid" nol-text-field [quiet]="true" type="search" aria-label="Missing search" aria-invalid="true" />
    <input class="quiet-locked" nol-text-field [quiet]="true" type="search" aria-label="Locked search" disabled />
  `
})
class TextFieldHostComponent {
  public readonly notes = input<string>(String.empty);
}

describe("TextFieldComponent", () => {
  let fixture: ComponentFixture<TextFieldHostComponent>;

  function render(theme = DefaultTheme.theme, mode = ThemeMode.Light): void {
    AppearanceFixture.apply(theme, mode);
    fixture = TestBed.createComponent(TextFieldHostComponent);
    fixture.detectChanges();
  }

  const field = (name: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), `.${name}`);

  afterEach(() => AppearanceFixture.reset());

  it("keeps the native input, takes the accent border while focused and dims while disabled", () => {
    render();

    field("search").focus();

    expect(field("search").classList.contains("nol-text-field")).toBe(true);
    expect(getComputedStyle(field("search")).borderTopColor).toBe(AppearanceFixture.readColor(DefaultTheme.theme, ThemeMode.Light, "accent"));
    expect([getComputedStyle(field("size")).opacity, getComputedStyle(field("size")).cursor]).toEqual(["0.5", "default"]);
  });

  it("draws a run of 500 characters without a space without kerning on several lines, pasted, typed or set by the app, and on one line with it", async () => {
    render();
    const names = ["search", "role", "brief", "notes"];
    const kerning = (): string[] => names.map(t => getComputedStyle(field(t)).fontKerning);
    const before = kerning();
    const during: string[] = [];
    const [search, role, brief] = names.map(t => DomFixture.oneOf(DomFixture.host(fixture), `.${t}`, HTMLElement));
    if (!(search instanceof HTMLInputElement) || !(role instanceof HTMLTextAreaElement) || !(brief instanceof HTMLTextAreaElement))
      throw new Error("A field is missing.");
    role.parentElement?.addEventListener("beforeinput", () => during.push(getComputedStyle(role).fontKerning));

    search.value = brief.value = "A".repeat(600);
    fixture.componentRef.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    const set = kerning();
    search.select();
    await userEvent.copy();
    role.focus();
    await userEvent.paste();
    const pasted = kerning();
    role.select();
    await userEvent.keyboard("A");

    expect([before, set, pasted, kerning()].map(t => t.join(" "))).toEqual(["auto auto auto auto", "auto auto none auto", "auto none none auto", "auto auto none auto"]);
    expect(during).toEqual(["none", "none"]);
  });

  it("takes the kerning back when the app cancels a paste of a long run, or the field's maximum length lets less than 500 characters of it in", async () => {
    render();
    const search = DomFixture.oneOf(DomFixture.host(fixture), ".search", HTMLInputElement);
    const role = DomFixture.oneOf(DomFixture.host(fixture), ".role", HTMLTextAreaElement);
    search.value = "A".repeat(600);
    search.select();
    await userEvent.copy();
    const cancel = (event: Event): void => event.preventDefault();
    const seen: string[] = [];
    role.parentElement?.addEventListener("beforeinput", cancel);
    for (const length of [600, 300]) {
      role.maxLength = length;
      role.focus();
      await userEvent.paste();
      await fixture.whenStable();
      seen.push(`${role.value.length} ${getComputedStyle(role).fontKerning}`);
      role.parentElement?.removeEventListener("beforeinput", cancel);
    }

    expect(seen).toEqual(["0 auto", "300 auto"]);
  });

  it("draws a long run it starts with without kerning from its first render on", () => {
    AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light);
    fixture = TestBed.createComponent(TextFieldHostComponent);
    fixture.componentRef.setInput("notes", "A".repeat(600));

    fixture.detectChanges();

    expect(getComputedStyle(field("notes")).fontKerning).toBe("none");
  });

  for (const panelSize of AppearanceFixture.panelSizes)
    it(`writes its text in the panel text role at panel size ${panelSize}, on one line or several`, () => {
      AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light, panelSize);
      fixture = TestBed.createComponent(TextFieldHostComponent);
      fixture.detectChanges();

      for (const name of ["search", "role"]) {
        const style = getComputedStyle(field(name));
        AppearanceFixture.expectRem(style.fontSize, 0.8125, panelSize);
        AppearanceFixture.expectRem(style.lineHeight, 1.125, panelSize);
      }
    });

  it("keeps the error border while invalid, focused or not", () => {
    render();
    const error = AppearanceFixture.readColor(DefaultTheme.theme, ThemeMode.Light, "error");
    const unfocused = getComputedStyle(field("ratio")).borderTopColor;

    field("ratio").focus();

    expect([unfocused, getComputedStyle(field("ratio")).borderTopColor]).toEqual([error, error]);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`draws a second line in the error color inside an invalid field's border while focused, on one line or several and in the quiet look, moving nothing, in the ${theme.id} theme in ${mode} mode`, () => {
        render(theme, mode);
        const border = AppearanceFixture.measureLook("border-width");
        const error = AppearanceFixture.readColor(theme, mode, "error");
        for (const name of ["ratio", "notes", "quiet-invalid"]) {
          const style = getComputedStyle(field(name));
          const box = JSON.stringify(field(name).getBoundingClientRect());
          const unfocused = style.outlineStyle;
          field(name).focus();

          expect([unfocused, style.outlineStyle, style.outlineColor, style.borderTopColor]).toEqual(["none", "solid", error, error]);
          AppearanceFixture.expectPixels(parseFloat(style.outlineWidth), border);
          AppearanceFixture.expectPixels(parseFloat(style.outlineOffset), -2 * border);
          expect(JSON.stringify(field(name).getBoundingClientRect())).toBe(box);
        }
        field("search").focus();
        expect(getComputedStyle(field("search")).outlineStyle).toBe("none");
      });

  it("draws a disabled field's border and text in GrayText under forced colors, and an enabled field's in FieldText", async () => {
    render();
    await ForcedColorsFixture.activateAsync();
    try {
      const ink = (name: string): string[] => [getComputedStyle(field(name)).borderTopColor, getComputedStyle(field(name)).color];
      const text = ForcedColorsFixture.resolve("FieldText");
      const gray = ForcedColorsFixture.resolve("GrayText");

      expect([ink("search"), ink("role"), ink("name"), ink("size"), ink("brief")]).toEqual([[text, text], [text, text], [gray, gray], [gray, gray], [gray, gray]]);
    }
    finally {
      await ForcedColorsFixture.resetAsync();
    }
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`keeps a cue in system colors while invalid under forced colors, a dashed CanvasText border twice as wide, with its size and text where they were, beside the focus outline, in the ${theme.id} theme in ${mode} mode`, async () => {
        render(theme, mode);
        const measure = (name: string): { look: (string | number)[]; color: string; size: number[]; inset: number } => {
          const style = getComputedStyle(field(name));
          const box = field(name).getBoundingClientRect();
          return { look: [style.borderTopStyle, parseFloat(style.borderTopWidth), style.outlineStyle], color: style.borderTopColor, size: [box.width, box.height],
            inset: parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft) };
        };
        const off = measure("ratio");
        await ForcedColorsFixture.activateAsync();
        try {
          const width = AppearanceFixture.measureLook("border-width");
          const valid = measure("search");
          const invalid = measure("ratio");
          field("ratio").focus();
          const focused = measure("ratio");
          const outline = getComputedStyle(field("ratio"));
          const text = ForcedColorsFixture.resolve("CanvasText");

          expect([valid.look, invalid.look, focused.look]).toEqual([["solid", width, "none"], ["dashed", width * 2, "none"], ["dashed", width * 2, "solid"]]);
          expect([invalid.color, focused.color, outline.outlineColor, parseFloat(outline.outlineWidth)]).toEqual([text, text, ForcedColorsFixture.resolve("Highlight"), width * 2]);
          for (const state of [invalid, focused]) {
            AppearanceFixture.expectPixels(state.inset, off.inset);
            AppearanceFixture.expectPixels(state.size[0] as number, off.size[0] as number);
            AppearanceFixture.expectPixels(state.size[1] as number, off.size[1] as number);
          }
        }
        finally {
          await ForcedColorsFixture.resetAsync();
        }
      });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`takes its colors and geometry from the ${theme.id} theme in ${mode} mode, the field height with no padding above or below its line`, () => {
        render(theme, mode);
        const style = getComputedStyle(field("search"));

        expect(style.backgroundColor).toBe(AppearanceFixture.readColor(theme, mode, "input"));
        expect(style.borderTopColor).toBe(AppearanceFixture.readColor(theme, mode, "input-border"));
        expect(style.color).toBe(AppearanceFixture.readColor(theme, mode, "input-text"));
        expect(getComputedStyle(field("search"), "::placeholder").color).toBe(AppearanceFixture.readColor(theme, mode, "placeholder"));
        AppearanceFixture.expectLook(style.minHeight, theme, "field-height", "min-height");
        AppearanceFixture.expectLook(style.paddingLeft, theme, "field-padding", "padding-left");
        AppearanceFixture.expectLook(style.width, theme, "text-field-width", "width");
        AppearanceFixture.expectLook(style.borderTopLeftRadius, theme, "radius-small", "border-top-left-radius");
        expect([parseFloat(style.paddingTop), parseFloat(style.paddingBottom)]).toEqual([0, 0]);
        AppearanceFixture.expectPixels(field("search").getBoundingClientRect().height, AppearanceFixture.measureLook("field-height"));
      });

  it("styles a native textarea as the same field: the accent border while focused, the error border while invalid, focused or not, and dimmed while disabled", () => {
    render();
    const error = AppearanceFixture.readColor(DefaultTheme.theme, ThemeMode.Light, "error");
    const invalid = getComputedStyle(field("notes")).borderTopColor;

    field("role").focus();
    const focused = getComputedStyle(field("role")).borderTopColor;
    field("notes").focus();

    expect([field("role").tagName, field("role").classList.contains("nol-text-field"), focused]).toEqual(["TEXTAREA", true, AppearanceFixture.readColor(DefaultTheme.theme, ThemeMode.Light, "accent")]);
    expect([invalid, getComputedStyle(field("notes")).borderTopColor]).toEqual([error, error]);
    expect([getComputedStyle(field("brief")).opacity, getComputedStyle(field("brief")).cursor]).toEqual(["0.5", "default"]);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`takes its colors and geometry on several lines from the ${theme.id} theme in ${mode} mode, at least the field height, with the field padding on every side, resized only up and down, aligned to the top of its line`, () => {
        render(theme, mode);
        const style = getComputedStyle(field("role"));
        const box = field("role").getBoundingClientRect();
        const padding = AppearanceFixture.measureLook("field-padding");
        const border = AppearanceFixture.measureLook("border-width");

        expect([style.backgroundColor, style.borderTopColor, style.color, getComputedStyle(field("role"), "::placeholder").color]).toEqual([
          AppearanceFixture.readColor(theme, mode, "input"), AppearanceFixture.readColor(theme, mode, "input-border"), AppearanceFixture.readColor(theme, mode, "input-text"),
          AppearanceFixture.readColor(theme, mode, "placeholder")
        ]);
        for (const side of [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft])
          AppearanceFixture.expectPixels(parseFloat(side), padding);
        AppearanceFixture.expectLook(style.minHeight, theme, "field-height", "min-height");
        AppearanceFixture.expectLook(style.width, theme, "text-field-width", "width");
        AppearanceFixture.expectLook(style.borderTopLeftRadius, theme, "radius-small", "border-top-left-radius");
        AppearanceFixture.expectPixels(box.height, parseFloat(style.lineHeight) * 4 + padding * 2 + border * 2);
        expect([box.height >= AppearanceFixture.measureLook("field-height"), style.resize, style.verticalAlign]).toEqual([true, "vertical", "top"]);
      });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`keeps the forced-colors looks on several lines, a solid border while valid, the focus outline in Highlight while focused, and the invalid cue with its size and text where they were, in the ${theme.id} theme in ${mode} mode`, async () => {
        render(theme, mode);
        const measure = (): { look: (string | number)[]; size: number[]; inset: number[] } => {
          const style = getComputedStyle(field("notes"));
          const box = field("notes").getBoundingClientRect();
          return { look: [style.borderTopStyle, parseFloat(style.borderTopWidth)], size: [box.width, box.height],
            inset: [parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft), parseFloat(style.borderTopWidth) + parseFloat(style.paddingTop)] };
        };
        const off = measure();
        await ForcedColorsFixture.activateAsync();
        try {
          const width = AppearanceFixture.measureLook("border-width");
          const invalid = measure();
          const valid = getComputedStyle(field("role"));
          const look = [valid.borderTopStyle, parseFloat(valid.borderTopWidth), valid.borderTopColor, valid.outlineStyle];
          field("role").focus();
          const focused = getComputedStyle(field("role"));

          expect(invalid.look).toEqual(["dashed", width * 2]);
          expect(look).toEqual(["solid", width, ForcedColorsFixture.resolve("CanvasText"), "none"]);
          expect([focused.outlineStyle, focused.outlineColor, parseFloat(focused.outlineWidth)]).toEqual(["solid", ForcedColorsFixture.resolve("Highlight"), width * 2]);
          for (const [index, value] of [...invalid.size, ...invalid.inset].entries())
            AppearanceFixture.expectPixels(value, [...off.size, ...off.inset][index] as number);
        }
        finally {
          await ForcedColorsFixture.resetAsync();
        }
      });

  const place = (name: string): number[] => {
    const style = getComputedStyle(field(name));
    const box = field(name).getBoundingClientRect();
    return [box.width, box.height, parseFloat(style.borderTopWidth), parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft)];
  };

  const expectPlace = (actual: number[], expected: number[]): void => {
    for (const [index, value] of actual.entries())
      AppearanceFixture.expectPixels(value, expected[index] ?? Number.NaN);
  };

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`takes the quiet look in the ${theme.id} theme in ${mode} mode: a transparent border of the field's width on the window fill, its placeholder in the muted text color, the plain field's size and text inset, the accent border while focused, the error border while invalid and dimmed while disabled`, () => {
        render(theme, mode);
        const style = getComputedStyle(field("quiet"));
        const sides = [style.borderTopColor, style.borderRightColor, style.borderBottomColor, style.borderLeftColor];
        const fill = style.backgroundColor;

        field("quiet").focus();
        const focused = getComputedStyle(field("quiet")).borderTopColor;

        expect(field("quiet").classList.contains("nol-text-field-quiet")).toBe(true);
        expect(field("search").classList.contains("nol-text-field-quiet")).toBe(false);
        expect(sides).toEqual(["rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0)"]);
        expect([fill, style.color]).toEqual([AppearanceFixture.readColor(theme, mode, "window"), AppearanceFixture.readColor(theme, mode, "input-text")]);
        expect(getComputedStyle(field("quiet"), "::placeholder").color).toBe(AppearanceFixture.readColor(theme, mode, "text-muted"));
        AppearanceFixture.expectPixels(parseFloat(style.borderTopWidth), AppearanceFixture.measureLook("border-width"));
        expectPlace(place("quiet"), place("search"));
        expect(focused).toBe(AppearanceFixture.readColor(theme, mode, "accent"));
        expect(getComputedStyle(field("quiet-invalid")).borderTopColor).toBe(AppearanceFixture.readColor(theme, mode, "error"));
        expect([getComputedStyle(field("quiet-locked")).opacity, getComputedStyle(field("quiet-locked")).cursor]).toEqual(["0.5", "default"]);
      });

  for (const mode of AppearanceFixture.modes)
    it(`keeps the quiet field's placeholder at 4.5:1 or more on its window fill in the kit's default theme in ${mode} mode, where the input's placeholder color would fall short`, () => {
      render(DefaultTheme.theme, mode);
      const style = getComputedStyle(field("quiet"));

      expect(AppearanceFixture.contrast(getComputedStyle(field("quiet"), "::placeholder").color, style.backgroundColor)).toBeGreaterThanOrEqual(4.5);
    });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`draws the quiet field as the plain field under forced colors, its system border, fill and size, the Highlight focus outline and the invalid and disabled cues, in the ${theme.id} theme in ${mode} mode`, async () => {
        render(theme, mode);
        await ForcedColorsFixture.activateAsync();
        try {
          const look = (name: string): (string | number)[] => {
            const style = getComputedStyle(field(name));
            return [style.borderTopStyle, parseFloat(style.borderTopWidth), style.borderTopColor, style.backgroundColor, style.color, style.outlineStyle];
          };
          const quiet = look("quiet");
          const plain = look("search");
          const width = AppearanceFixture.measureLook("border-width");
          expectPlace(place("quiet"), place("search"));
          field("quiet").focus();
          const focused = getComputedStyle(field("quiet"));

          expect(quiet).toEqual(plain);
          expect(quiet.slice(0, 3)).toEqual(["solid", width, ForcedColorsFixture.resolve("FieldText")]);
          expect([focused.outlineStyle, focused.outlineColor, parseFloat(focused.outlineWidth)]).toEqual(["solid", ForcedColorsFixture.resolve("Highlight"), width * 2]);
          expect(look("quiet-invalid").slice(0, 3)).toEqual(["dashed", width * 2, ForcedColorsFixture.resolve("CanvasText")]);
          expect([getComputedStyle(field("quiet-locked")).borderTopColor, getComputedStyle(field("quiet-locked")).color]).toEqual([ForcedColorsFixture.resolve("GrayText"), ForcedColorsFixture.resolve("GrayText")]);
        }
        finally {
          await ForcedColorsFixture.resetAsync();
        }
      });

  it("keeps the margin a single-class rule outside gives it, whatever order the page loaded the stylesheets in", () => {
    render();
    const element = field("size");
    const left = element.getBoundingClientRect().left;
    ComponentStyleFixture.addBefore(element, ".size { margin-inline-start: 12px; }");

    AppearanceFixture.expectPixels(element.getBoundingClientRect().left - left, 12);
    expect(ComponentStyleFixture.of(element).textContent).toMatch(/:where\(\[_nghost-[\w-]+\]\) \{\s*margin: 0;\s*\}/);
  });
});
