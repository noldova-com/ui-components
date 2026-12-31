/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { ButtonComponent } from "../../../../src/app/components/button/button.component";
import { ButtonVariant } from "../../../../src/app/enums/button-variant";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";

@Component({
  imports: [ButtonComponent],
  template: `
    <button type="button" class="before">Before</button>
    @for (variant of variants; track variant) {
      <button type="button" [class]="'on-' + variant" nol-button [variant]="variant" aria-pressed="true">Monday</button>
      <button type="button" [class]="'off-' + variant" nol-button [variant]="variant" aria-pressed="false">Sunday</button>
      <button type="button" [class]="'gone-' + variant" nol-button [variant]="variant" aria-pressed="true" disabled>Monday</button>
      <button type="button" [class]="'locked-' + variant" nol-button [variant]="variant" aria-pressed="true" aria-disabled="true">Monday</button>
      <button type="button" [class]="'dim-' + variant" nol-button [variant]="variant" aria-pressed="false" aria-disabled="true">Monday</button>
    }
    <button type="button" class="on-danger" nol-button [danger]="true" aria-pressed="true">Delete</button>
    <button type="button" class="on-overlay" nol-button [variant]="text" [overlay]="true" aria-pressed="true">Zoom</button>
    <button type="button" class="gone-overlay" nol-button [variant]="text" [overlay]="true" aria-pressed="true" disabled>Zoom</button>
    <button type="button" class="locked-overlay" nol-button [variant]="text" [overlay]="true" aria-pressed="true" aria-disabled="true">Zoom</button>
    <button type="button" class="dim-overlay" nol-button [variant]="text" [overlay]="true" aria-pressed="false" aria-disabled="true">Zoom</button>
    <button type="button" class="on-backdrop" nol-button [variant]="text" [overlay]="true" [backdrop]="true" aria-pressed="true">Zoom</button>
  `
})
class PressedButtonHostComponent {
  protected readonly variants: readonly ButtonVariant[] = [
    ButtonVariant.Primary,
    ButtonVariant.Secondary,
    ButtonVariant.Text,
    ButtonVariant.Outlined,
    ButtonVariant.Accent
  ];
  protected readonly text: ButtonVariant = ButtonVariant.Text;
}

describe("ButtonComponent pressed in under forced colors", () => {
  const variants = ["Primary", "Secondary", "Text", "Outlined", "Accent"];
  const pressed = [...variants, "danger", "overlay", "backdrop"];
  let fixture: ComponentFixture<PressedButtonHostComponent>;

  async function renderAsync(mode: Parameters<typeof AppearanceFixture.apply>[1]): Promise<void> {
    AppearanceFixture.apply(DefaultTheme.theme, mode);
    fixture = TestBed.createComponent(PressedButtonHostComponent);
    fixture.detectChanges();
    await ForcedColorsFixture.activateAsync();
  }

  const button = (name: string): HTMLButtonElement => DomFixture.oneOf(DomFixture.host(fixture), `button.${name}`, HTMLButtonElement);
  const look = (name: string): readonly string[] => {
    const style = getComputedStyle(button(name));
    return [style.backgroundColor, style.color, style.backgroundImage];
  };
  const system = (...names: readonly string[]): readonly string[] => names.map(t => ForcedColorsFixture.resolve(t));

  const pressedLine = (name: string): string => {
    const [gray, canvas] = system("GrayText", "Canvas");
    const border = AppearanceFixture.measureLook("border-width");
    return name.endsWith("Text")
      ? `${canvas} 0px 0px 0px ${border * 2}px inset, ${gray} 0px 0px 0px ${border * 3}px inset`
      : `${gray} 0px 0px 0px ${border}px inset`;
  };

  afterEach(async () => {
    AppearanceFixture.reset();
    await ForcedColorsFixture.resetAsync();
  });

  for (const mode of AppearanceFixture.modes) {
    it(`is HighlightText on Highlight in every variant, at rest and under the pointer, where an unpressed one isn't, in ${mode} mode`, async () => {
      await renderAsync(mode);
      const chosen = [...system("Highlight", "HighlightText"), "none"];

      for (const name of pressed.map(t => `on-${t}`)) {
        const box = button(name).getBoundingClientRect();
        expect([name, look(name)]).toEqual([name, chosen]);
        await userEvent.hover(button(name));
        await DomChangeFixture.untilAsync(() => expect(button(name).matches(":hover")).toBe(true));
        const style = getComputedStyle(button(name));
        expect([name, look(name), style.outlineStyle, style.outlineColor]).toEqual([name, chosen, "dashed", chosen[1]]);
        expect(button(name).getBoundingClientRect()).toEqual(box);
      }
      expect(variants.filter(t => look(`off-${t}`)[0] === chosen[0])).toEqual([]);
    });

    it(`keeps a focus outline that shows on its fill or beside it, in ${mode} mode`, async () => {
      await renderAsync(mode);
      button("before").focus();
      const [highlight, text] = system("Highlight", "HighlightText");
      const border = AppearanceFixture.measureLook("border-width");
      for (const name of pressed.map(t => `on-${t}`)) {
        button(name).focus();
        await userEvent.keyboard("{Shift}");
        const style = getComputedStyle(button(name));
        const isInside = name === "on-Text";

        expect([name, button(name).matches(":focus-visible"), style.outlineStyle, style.outlineColor])
          .toEqual([name, true, "solid", isInside ? text : highlight]);
        AppearanceFixture.expectPixels(parseFloat(style.outlineWidth), border * 2);
        AppearanceFixture.expectPixels(parseFloat(style.outlineOffset), border * (isInside ? -3 : 2));
      }
    });

    it(`is GrayText on Canvas with a second GrayText line inside its border while disabled or aria-disabled, in ${mode} mode`, async () => {
      await renderAsync(mode);
      const [gray, canvas] = system("GrayText", "Canvas");
      for (const name of [...variants, "overlay"].flatMap(t => [`gone-${t}`, `locked-${t}`])) {
        const style = getComputedStyle(button(name));

        expect([name, look(name), style.boxShadow, style.outlineStyle, style.opacity]).toEqual([name, [canvas, gray, "none"], pressedLine(name), "none", "1"]);
      }
    });

    it(`keeps the focus outline under the pointer, pressed or not, and shows the hover dashes again once the focus is gone, in ${mode} mode`, async () => {
      await renderAsync(mode);
      const outline = (name: string): readonly string[] => {
        const { outlineStyle, outlineWidth, outlineColor, outlineOffset } = getComputedStyle(button(name));
        return [outlineStyle, outlineWidth, outlineColor, outlineOffset];
      };
      for (const name of [...pressed.map(t => `on-${t}`), ...variants.map(t => `off-${t}`)]) {
        await userEvent.unhover(button(name));
        button(name).focus();
        await userEvent.keyboard("{Shift}");
        const focused = outline(name);
        await userEvent.hover(button(name));
        await DomChangeFixture.untilAsync(() => expect(button(name).matches(":hover:focus-visible")).toBe(true));
        const both = outline(name);
        button("before").focus();

        expect([name, focused[0], both]).toEqual([name, "solid", focused]);
        expect([name, outline(name)[0]]).toEqual([name, "dashed"]);
      }
    });

    it(`tells a pressed aria-disabled button from an unpressed one also while focused, moving nothing, in ${mode} mode`, async () => {
      await renderAsync(mode);
      const [highlight] = system("Highlight");
      for (const name of [...variants, "overlay"]) {
        const [on, off] = [`locked-${name}`, `dim-${name}`] as const;
        const box = button(on).getBoundingClientRect();
        const focusedLook = async (t: string): Promise<readonly string[]> => {
          button(t).focus();
          await userEvent.keyboard("{Shift}");
          const style = getComputedStyle(button(t));
          return [style.outlineStyle, style.outlineColor, style.boxShadow];
        };

        expect([name, await focusedLook(on)]).toEqual([name, ["solid", highlight, pressedLine(on)]]);
        expect(button(on).getBoundingClientRect()).toEqual(box);
        expect([name, await focusedLook(off)]).toEqual([name, ["solid", highlight, "none"]]);
        expect([name, getComputedStyle(button(on)).boxShadow]).toEqual([name, pressedLine(on)]);
      }
    });
  }
});
