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

import { ChoicePillsComponent } from "../../src/app/components/choice-pills/choice-pills.component";
import { FileBadgeComponent } from "../../src/app/components/file-badge/file-badge.component";
import { IconButtonComponent } from "../../src/app/components/icon-button/icon-button.component";
import { MenuItemComponent } from "../../src/app/components/menu/menu-item.component";
import { MenuComponent } from "../../src/app/components/menu/menu.component";
import { SectionHeaderComponent } from "../../src/app/components/section-header/section-header.component";
import { SelectComponent } from "../../src/app/components/select/select.component";
import { TabComponent } from "../../src/app/components/tab/tab.component";
import { ThemeMode } from "../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../src/app/models/default-theme";
import { SelectOption } from "../../src/app/models/select-option";
import { TabStatus } from "../../src/app/models/tab-status";
import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { DomFixture } from "../fixtures/dom.fixture";
import { EmulatedMediaFixture } from "../fixtures/emulated-media.fixture";
import { ForcedColorsFixture } from "../fixtures/forced-colors.fixture";

@Component({
  imports: [ChoicePillsComponent, FileBadgeComponent, IconButtonComponent, MenuComponent, MenuItemComponent, SectionHeaderComponent, SelectComponent, TabComponent],
  template: `
    <button type="button" class="glyph rest">x</button>
    <button type="button" class="glyph pointed" data-nol-state="Hover">x</button>
    <button type="button" class="glyph pressed" aria-pressed="true">x</button>
    <button type="button" class="glyph open" aria-haspopup="menu" aria-expanded="true">x</button>
    <button type="button" class="glyph unfolded" aria-expanded="true">x</button>
    <button type="button" class="glyph off" aria-pressed="true" disabled>x</button>
    <button type="button" class="glyph pointed-off" data-nol-state="Hover" disabled>x</button>
    <button type="button" class="glyph own" aria-pressed="true">x</button>
    <div role="tab" class="glyph chosen" aria-selected="true">x</div>
    <button nol-icon-button class="on-button" icon="settings" label="On"></button>
    <button nol-icon-button class="off-button" icon="settings" label="Off" disabled></button>
    <div role="tablist">
      <nol-tab class="tab-rest" label="One" icon="chat" [closeShown]="true" />
      <nol-tab class="tab-selected" label="Two" icon="chat" [selected]="true" />
      <nol-tab class="tab-pointed" label="Three" icon="chat" data-nol-state="Hover" />
      <nol-tab class="tab-dimmed" label="Four" icon="chat" dimmed="asleep" />
      <nol-tab class="tab-dimmed-image" label="Five" imageGlyph="public" dimmed="asleep" />
      <nol-tab class="tab-dimmed-status" label="Six" [status]="status" dimmed="asleep" />
    </div>
    <nol-menu style="width: 18rem;">
      <button nol-menu-item class="item" label="Settings" icon="settings"></button>
      <button nol-menu-item class="item-pointed" label="Search" icon="search" data-nol-state="Hover"></button>
      <button nol-menu-item class="item-danger" label="Delete" icon="delete" [danger]="true"></button>
      <button nol-menu-item class="item-danger-pointed" label="Delete" icon="delete" [danger]="true" data-nol-state="Hover"></button>
      <button nol-menu-item class="item-danger-focused" label="Delete" icon="delete" [danger]="true" data-nol-state="Focus"></button>
      <button nol-menu-item class="item-danger-current" label="Delete" icon="delete" [danger]="true" aria-current="true"></button>
      <button nol-menu-item class="item-danger-open" label="Delete" icon="delete" [danger]="true" aria-expanded="true"></button>
    </nol-menu>
    <nol-choice-pills label="Mode" value="a" [options]="pills" [iconOnly]="true" />
    <nol-section-header class="header" label="Files" [collapsible]="true" />
    <nol-section-header class="header-pointed" label="Files" [collapsible]="true" data-nol-state="Hover" />
    <nol-section-header class="header-quiet" label="Files" [collapsible]="true" [quiet]="true" />
    <nol-select label="Theme" value="a" [options]="options" />
    <nol-file-badge fileName="folder" [isFolder]="true" />
  `,
  styles: `
    .glyph { color: var(--nol-icon-color); }
    .own { --nol-icon-color: rgb(1, 2, 3); }
  `
})
class IconColorsHostComponent {
  protected readonly status: TabStatus = new TabStatus("error", "Can't reach this page");
  protected readonly pills: readonly SelectOption[] = [new SelectOption("a", "Light", null, false, "light_mode"), new SelectOption("b", "Dark", null, false, "dark_mode")];
  protected readonly options: readonly SelectOption[] = [new SelectOption("a", "Light", null, false, "light_mode"), new SelectOption("b", "Paint", null, false, "palette", "rgb(4, 5, 6)")];
}

describe("The kit's icon colors", () => {
  let fixture: ComponentFixture<IconColorsHostComponent>;

  beforeEach(() => {
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(IconColorsHostComponent);
    fixture.detectChanges();
  });

  afterEach(async () => {
    (await AppearanceFixture.parkPointerAsync()).remove();
    fixture.destroy();
    await EmulatedMediaFixture.resetAsync();
    AppearanceFixture.reset();
  });

  const find = (selector: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), selector);
  const colorOf = (selector: string): string => getComputedStyle(find(selector)).color;

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes) {
      it(`give the icons of a button or a tab the text's color while it is under the pointer, on or open, and leave the others, in the ${theme.id} theme in ${mode} mode`, () => {
        AppearanceFixture.apply(theme, mode);
        const [icon, text] = [AppearanceFixture.readColor(theme, mode, "icon-color"), AppearanceFixture.readColor(theme, mode, "text")];

        expect([".rest", ".unfolded", ".pointed-off"].map(colorOf)).toEqual([icon, icon, icon]);
        expect([".pointed", ".pressed", ".off", ".open", ".chosen"].map(colorOf)).toEqual(Array(5).fill(text));
        expect(colorOf(".own")).toBe("rgb(1, 2, 3)");
      });

      it(`reach the icons of the kit's parts, in the ${theme.id} theme in ${mode} mode`, () => {
        AppearanceFixture.apply(theme, mode);
        const read = (key: string): string => AppearanceFixture.readColor(theme, mode, key);

        expect([".tab-rest .nol-tab-icon", ".tab-rest .nol-tab-close", ".tab-selected .nol-tab-close", ".item .nol-menu-item-icon", ".header .nol-section-header-caret",
          ".nol-select-arrow", ".nol-select-icon", "nol-file-badge"].map(colorOf)).toEqual(Array(8).fill(read("icon-color")));
        expect([".tab-selected .nol-tab-icon", ".header-pointed .nol-section-header-caret", ".item-pointed .nol-menu-item-icon", ".item-danger .nol-menu-item-icon", ".header-quiet .nol-section-header-caret"].map(colorOf))
          .toEqual([read("text"), read("text"), read("menu-text"), read("error"), read("text-faint")]);
      });
    }

  it("give a real pointer the text's color on what it is over, and take it back after it", async () => {
    await userEvent.hover(find(".rest"));
    const over = colorOf(".rest");
    (await AppearanceFixture.parkPointerAsync()).remove();

    expect([over, colorOf(".rest")]).toEqual([AppearanceFixture.readColor(DefaultTheme.theme, ThemeMode.Light, "text"), AppearanceFixture.readColor(DefaultTheme.theme, ThemeMode.Light, "icon-color")]);
  });

  for (const mode of AppearanceFixture.modes) {
    it(`keep a button that is switched off at no more than half the contrast of one that is on, in ${mode} mode`, () => {
      AppearanceFixture.apply(DefaultTheme.theme, mode);
      const window = AppearanceFixture.readColor(DefaultTheme.theme, mode, "window");
      const numbers = (color: string): readonly number[] => (color.match(/[\d.]+/gu) ?? []).map(Number);
      const fade = Number(getComputedStyle(find(".off-button .nol-icon-button-face")).opacity);
      const ground = numbers(window);
      const faded = numbers(colorOf(".off-button")).map((t, index) => t * fade + (ground[index] ?? 0) * (1 - fade));

      expect(AppearanceFixture.contrast(colorOf(".on-button"), window)).toBeGreaterThanOrEqual(2 * AppearanceFixture.contrast(`rgb(${faded.join(", ")})`, window));
    });

    it(`keep a dimmed tab's icons at 3:1 or more once they are faded, on the window and the panel, in ${mode} mode`, () => {
      AppearanceFixture.apply(DefaultTheme.theme, mode);
      const numbers = (color: string): readonly number[] => (color.match(/[\d.]+/gu) ?? []).map(Number);

      for (const [glyph, faded] of [[".tab-dimmed .nol-tab-icon", ".tab-dimmed .nol-tab-icon"], [".tab-dimmed-image .nol-tab-image-glyph", ".tab-dimmed-image .nol-tab-image"],
        [".tab-dimmed-status .nol-tab-status", ".tab-dimmed-status .nol-tab-status"]] as const)
        for (const key of ["window", "panel"]) {
          const ground = AppearanceFixture.readColor(DefaultTheme.theme, mode, key);
          const fade = Number(getComputedStyle(find(faded)).opacity);
          const shown = numbers(colorOf(glyph)).map((t, index) => t * fade + (numbers(ground)[index] ?? 0) * (1 - fade));

          expect(fade).toBe(0.6);
          expect(AppearanceFixture.contrast(`rgb(${shown.join(", ")})`, ground)).toBeGreaterThanOrEqual(3);
        }
    });

    it(`keep the error color of a menu item that deletes under the pointer, focused, current and open, in ${mode} mode`, async () => {
      AppearanceFixture.apply(DefaultTheme.theme, mode);
      const states = ["", "-pointed", "-focused", "-current", "-open"].map(t => `.item-danger${t} .nol-menu-item-icon`);
      const error = AppearanceFixture.readColor(DefaultTheme.theme, mode, "error");

      expect(states.map(colorOf)).toEqual(states.map(() => error));
      await userEvent.hover(find(".item-danger"));
      expect(colorOf(".item-danger .nol-menu-item-icon")).toBe(error);
      find("nol-menu").classList.add("nol-menu-pointer-still");
      expect(colorOf(".item-danger .nol-menu-item-icon")).toBe(error);
    });

    it(`take the strong text's color for whoever asks for more contrast, in ${mode} mode`, async () => {
      AppearanceFixture.apply(DefaultTheme.theme, mode);
      await EmulatedMediaFixture.emulateAsync("prefers-contrast", "more");

      const icons = [".rest", ".pointed", ".pressed", ".open", ".chosen", ".tab-rest .nol-tab-icon", ".tab-rest .nol-tab-close", ".tab-selected .nol-tab-icon", ".tab-pointed .nol-tab-icon",
        ".item .nol-menu-item-icon", ".item-pointed .nol-menu-item-icon", ".header-pointed .nol-section-header-caret", ".nol-choice-pill-selected .nol-choice-pill-glyph"];

      expect(icons.map(colorOf)).toEqual(icons.map(() => AppearanceFixture.readColor(DefaultTheme.theme, mode, "text-strong")));
      expect(colorOf(".item-danger-pointed .nol-menu-item-icon")).toBe(AppearanceFixture.readColor(DefaultTheme.theme, mode, "error"));
    });

    it(`leave a pressed button's own system color under forced colors, in ${mode} mode`, async () => {
      AppearanceFixture.apply(DefaultTheme.theme, mode);
      await ForcedColorsFixture.activateAsync();

      expect(getComputedStyle(find(".pressed")).getPropertyValue("--nol-icon-color")).toBe(getComputedStyle(document.documentElement).getPropertyValue("--nol-icon-color"));
    });
  }
});
