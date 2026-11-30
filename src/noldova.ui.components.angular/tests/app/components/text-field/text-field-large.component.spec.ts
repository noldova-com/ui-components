/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { IconButtonComponent } from "../../../../src/app/components/icon-button/icon-button.component";
import { TextFieldBoxComponent } from "../../../../src/app/components/text-field/text-field-box.component";
import { TextFieldEndDirective } from "../../../../src/app/components/text-field/text-field-end.directive";
import { TextFieldComponent } from "../../../../src/app/components/text-field/text-field.component";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [IconButtonComponent, TextFieldBoxComponent, TextFieldComponent, TextFieldEndDirective],
  template: `
    <input class="plain" nol-text-field aria-label="Name" />
    <input class="large" nol-text-field [large]="large()" type="search" aria-label="Search the docs" placeholder="Search the docs" />
    <input class="quiet" nol-text-field [large]="true" [quiet]="true" type="search" aria-label="Search the site" />
    <textarea class="notes" nol-text-field [large]="true" rows="3" aria-label="Notes"></textarea>
    <nol-text-field-box class="glyph" icon="search">
      <input nol-text-field [large]="true" type="search" aria-label="Search the guides" />
    </nol-text-field-box>
    <nol-text-field-box class="button">
      <input nol-text-field [large]="true" type="search" aria-label="Search the pages" />
      <button type="button" nol-icon-button icon="close" label="Clear"></button>
    </nol-text-field-box>
    <nol-text-field-box class="end">
      <input nol-text-field [large]="true" type="search" aria-label="Search the notes" aria-describedby="end-count" />
      <span id="end-count" nolTextFieldEnd>12 results</span>
    </nol-text-field-box>
  `
})
class TextFieldLargeHostComponent {
  public readonly large = signal(true);
}

describe("TextFieldComponent's large size", () => {
  let fixture: ComponentFixture<TextFieldLargeHostComponent>;

  const element = (selector: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), selector);
  const input = (name: string): HTMLElement => element(`.${name} > input`);
  const rect = (target: HTMLElement): DOMRect => target.getBoundingClientRect();

  async function renderAsync(theme = DefaultTheme.theme, mode = ThemeMode.Light): Promise<void> {
    AppearanceFixture.apply(theme, mode);
    fixture = TestBed.createComponent(TextFieldLargeHostComponent);
    fixture.detectChanges();
    await DomChangeFixture.untilAsync(() => {
      const box = element(".end");
      const width = Number.parseFloat(getComputedStyle(box).getPropertyValue("--nol-text-field-end-width"));
      AppearanceFixture.expectPixels(width, rect(element(".end > .nol-text-field-end")).width);
    });
  }

  function expectLargeLook(field: HTMLElement): void {
    const style = getComputedStyle(field);
    AppearanceFixture.expectPixels(rect(field).height, AppearanceFixture.measureLook("site-field-height"));
    AppearanceFixture.expectPixels(parseFloat(style.borderTopLeftRadius), AppearanceFixture.measureLook("site-radius"));
    AppearanceFixture.expectPixels(parseFloat(style.fontSize), AppearanceFixture.measureLook("site-text"));
    AppearanceFixture.expectPixels(parseFloat(style.lineHeight), parseFloat(style.fontSize) * 1.6);
  }

  function expectLarge(field: HTMLElement): void {
    const style = getComputedStyle(field);
    const padding = AppearanceFixture.measureLook("site-field-padding");
    expectLargeLook(field);
    AppearanceFixture.expectPixels(parseFloat(style.paddingLeft), padding);
    AppearanceFixture.expectPixels(parseFloat(style.paddingRight), padding);
  }

  afterEach(() => AppearanceFixture.reset());

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`stands the site field height high, with the site field padding at each side, the site radius and the site text, in the field's own colors, quiet too, in the ${theme.id} theme in ${mode} mode`, async () => {
        await renderAsync(theme, mode);
        const plain = getComputedStyle(element(".plain"));
        const large = getComputedStyle(element(".large"));

        expect(AppearanceFixture.measureLook("site-field-height") > AppearanceFixture.measureLook("field-height")).toBe(true);
        expectLarge(element(".large"));
        expectLarge(element(".quiet"));
        AppearanceFixture.expectPixels(rect(element(".plain")).height, AppearanceFixture.measureLook("field-height"));
        expect([large.borderTopColor, large.backgroundColor, large.color, large.borderTopWidth]).toEqual([plain.borderTopColor, plain.backgroundColor, plain.color, plain.borderTopWidth]);
        expect([getComputedStyle(element(".quiet")).borderTopColor, getComputedStyle(element(".quiet")).backgroundColor]).toEqual([
          "rgba(0, 0, 0, 0)", AppearanceFixture.readColor(theme, mode, "window")
        ]);
      });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`keeps a large field's glyph, button and end text in their places with its height and padding, the end text at its text size, in the ${theme.id} theme in ${mode} mode`, async () => {
        await renderAsync(theme, mode);
        const padding = AppearanceFixture.measureLook("site-field-padding");
        const border = AppearanceFixture.measureLook("border-width");

        const glyphField = rect(input("glyph"));
        const glyph = rect(element(".glyph > .nol-text-field-start"));
        expectLargeLook(input("glyph"));
        AppearanceFixture.expectPixels(glyph.left - glyphField.left - border, padding);
        AppearanceFixture.expectPixels(glyph.top - glyphField.top, glyphField.bottom - glyph.bottom);
        AppearanceFixture.expectPixels(glyphField.left + border + parseFloat(getComputedStyle(input("glyph")).paddingLeft) - glyph.right, AppearanceFixture.measureLook("space-2"));

        const buttonField = rect(input("button"));
        const button = rect(element(".button > button"));
        const inset = (AppearanceFixture.measureLook("site-field-height") - border * 2 - AppearanceFixture.measureLook("icon-button-target")) / 2;
        expectLargeLook(input("button"));
        AppearanceFixture.expectPixels(button.top - buttonField.top, buttonField.bottom - button.bottom);
        AppearanceFixture.expectPixels(buttonField.right - border - button.right, inset);
        AppearanceFixture.expectPixels(button.left - (buttonField.right - border - parseFloat(getComputedStyle(input("button")).paddingRight)), padding);

        const endField = rect(input("end"));
        const end = element(".end > .nol-text-field-end");
        expectLargeLook(input("end"));
        AppearanceFixture.expectPixels(endField.right - border - rect(end).right, padding);
        AppearanceFixture.expectPixels(parseFloat(getComputedStyle(end).fontSize), AppearanceFixture.measureLook("site-text"));
        AppearanceFixture.expectPixels(rect(end).top - endField.top, endField.bottom - rect(end).bottom);
      });

  it("pads a large field on several lines with the site field padding on every side", async () => {
    await renderAsync();
    const style = getComputedStyle(element(".notes"));

    for (const side of [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft])
      AppearanceFixture.expectPixels(parseFloat(side), AppearanceFixture.measureLook("site-field-padding"));
    AppearanceFixture.expectPixels(parseFloat(style.borderTopLeftRadius), AppearanceFixture.measureLook("site-radius"));
  });

  it("returns to the field height, padding, radius and panel text when large is turned off", async () => {
    await renderAsync();

    fixture.componentInstance.large.set(false);
    fixture.detectChanges();
    const style = getComputedStyle(element(".large"));

    expect(element(".large").classList.contains("nol-text-field-large")).toBe(false);
    AppearanceFixture.expectPixels(rect(element(".large")).height, AppearanceFixture.measureLook("field-height"));
    AppearanceFixture.expectPixels(parseFloat(style.paddingLeft), AppearanceFixture.measureLook("field-padding"));
    AppearanceFixture.expectPixels(parseFloat(style.borderTopLeftRadius), AppearanceFixture.measureLook("radius-small"));
    AppearanceFixture.expectPixels(parseFloat(style.fontSize), AppearanceFixture.measureLook("text-panel"));
  });
});
