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

import { IconButtonComponent } from "../../../../src/app/components/icon-button/icon-button.component";
import { TextFieldBoxComponent } from "../../../../src/app/components/text-field/text-field-box.component";
import { TextFieldComponent } from "../../../../src/app/components/text-field/text-field.component";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";

@Component({
  imports: [IconButtonComponent, TextFieldBoxComponent, TextFieldComponent],
  template: `
    <button type="button" class="elsewhere">Elsewhere</button>
    <div class="text"><input nol-text-field aria-label="Name" value="Monday" aria-invalid="true" /><span class="beside">Beside</span></div>
    <div class="text-below">Below</div>
    <div class="number"><input nol-text-field type="number" aria-label="Size" value="12" aria-invalid="true" /><span class="beside">Beside</span></div>
    <div class="number-below">Below</div>
    <div class="area"><textarea nol-text-field rows="3" aria-label="Notes" aria-invalid="true" [value]="notes"></textarea><span class="beside">Beside</span></div>
    <div class="area-below">Below</div>
    <div class="box" style="display: flex">
      <nol-text-field-box>
        <input nol-text-field aria-label="Folder" value="Tuesday" aria-invalid="true" />
        <button type="button" nol-icon-button icon="folder_open" label="Choose folder"></button>
      </nol-text-field-box>
      <span class="beside">Beside</span>
    </div>
    <div class="box-below">Below</div>
  `
})
class FieldsWithNeighborsHostComponent {
  protected readonly notes: string = "Monday and Tuesday";
}

describe("An invalid text field's focus", () => {
  let fixture: ComponentFixture<FieldsWithNeighborsHostComponent>;

  const part = (selector: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), selector);
  const box = (element: HTMLElement): readonly number[] => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return [left, top, width, height];
  };

  // Where the field's text stands: its box less its border and padding, as far as it is scrolled.
  function textBox(field: HTMLElement): readonly number[] {
    const style = getComputedStyle(field);
    const [left = 0, top = 0, width = 0, height = 0] = box(field);
    const [start, before, end, after] = [
      parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft),
      parseFloat(style.borderTopWidth) + parseFloat(style.paddingTop),
      parseFloat(style.borderRightWidth) + parseFloat(style.paddingRight),
      parseFloat(style.borderBottomWidth) + parseFloat(style.paddingBottom)
    ] as const;
    return [left + start - field.scrollLeft, top + before - field.scrollTop, width - start - end, height - before - after];
  }

  async function settledAsync(): Promise<void> {
    await fixture.whenStable();
    await new Promise(resolve => requestAnimationFrame(resolve));
  }

  afterEach(async () => {
    AppearanceFixture.reset();
    await ForcedColorsFixture.resetAsync();
  });

  for (const mode of AppearanceFixture.modes)
    for (const isForced of [false, true])
      it(`moves neither the field, its text nor what stands beside and below it, in ${mode} mode${isForced ? " under forced colors" : String.empty}`, async () => {
        AppearanceFixture.apply(DefaultTheme.theme, mode);
        if (isForced)
          await ForcedColorsFixture.activateAsync();
        fixture = TestBed.createComponent(FieldsWithNeighborsHostComponent);
        fixture.detectChanges();
        await settledAsync();

        for (const name of ["text", "number", "area", "box"]) {
          const field = part(`.${name} [nol-text-field]`);
          const places = (): readonly (readonly number[])[] => [box(field), textBox(field), box(part(`.${name} .beside`)), box(part(`.${name}-below`))];
          await userEvent.click(part(".elsewhere"));
          await settledAsync();
          const before = places();
          field.focus();
          await settledAsync();
          const during = [document.activeElement === field, getComputedStyle(field).outlineStyle, places()];
          await userEvent.click(part(".elsewhere"));
          await settledAsync();

          expect([name, during]).toEqual([name, [true, "solid", before]]);
          expect([name, getComputedStyle(field).outlineStyle, places()]).toEqual([name, "none", before]);
        }
      });
});
