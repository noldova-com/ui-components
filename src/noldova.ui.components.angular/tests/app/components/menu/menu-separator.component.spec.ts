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

import { MenuGroupComponent } from "../../../../src/app/components/menu/menu-group.component";
import { MenuItemComponent } from "../../../../src/app/components/menu/menu-item.component";
import { MenuSeparatorComponent } from "../../../../src/app/components/menu/menu-separator.component";
import { MenuComponent } from "../../../../src/app/components/menu/menu.component";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { RowFillFixture } from "../../../fixtures/row-fill.fixture";

@Component({
  imports: [MenuComponent, MenuGroupComponent, MenuItemComponent, MenuSeparatorComponent],
  template: `
    <div style="display: flex; align-items: start;">
      <nol-menu class="parted">
        <button nol-menu-item class="close" label="Close"></button>
        <button nol-menu-item class="others" label="Close others"></button>
        <nol-menu-separator />
        <button nol-menu-item class="right" label="Split right"></button>
      </nol-menu>
      <nol-menu class="stray">
        <nol-menu-separator />
        <nol-menu-separator />
        <button nol-menu-item class="close" label="Close"></button>
        <nol-menu-separator />
        <nol-menu-separator />
        <nol-menu-separator />
        <button nol-menu-item class="right" label="Split right"></button>
        <nol-menu-separator />
        <nol-menu-separator />
      </nol-menu>
      <nol-menu class="single">
        <nol-menu-separator />
        <button nol-menu-item class="close" label="Close"></button>
        <nol-menu-separator />
      </nol-menu>
      <nol-menu class="empty"><nol-menu-separator /></nol-menu>
      <nol-menu class="scrolling">
        <nol-menu-group label="Folders" [maxRows]="2">
          <button nol-menu-item label="Harbor"></button>
          <button nol-menu-item label="Orchard"></button>
          <button nol-menu-item label="Lantern"></button>
        </nol-menu-group>
        <nol-menu-separator />
        <button nol-menu-item class="open" label="Open a folder"></button>
      </nol-menu>
    </div>
  `
})
class SeparatorHostComponent {}

describe("MenuSeparatorComponent", () => {
  let fixture: ComponentFixture<SeparatorHostComponent>;

  const menu = (name: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), `nol-menu.${name}`);
  const row = (name: string, label: string): HTMLElement => DomFixture.one(menu(name), `.${label}`);
  const shown = (name: string): readonly HTMLElement[] =>
    [...menu(name).querySelectorAll<HTMLElement>("nol-menu-separator")].filter(t => getComputedStyle(t).display !== "none");
  const gap = (upper: Element, lower: Element): number => RowFillFixture.edgesOf(lower)[0] - RowFillFixture.edgesOf(upper)[1];
  const expectParted = (): void => {
    const groupGap = AppearanceFixture.measureLook("menu-group-gap");
    AppearanceFixture.expectPixels(gap(row("parted", "close"), row("parted", "others")), AppearanceFixture.measureLook("row-gap"));
    AppearanceFixture.expectPixels(gap(row("parted", "others"), row("parted", "right")), groupGap);
    AppearanceFixture.expectPixels(gap(row("stray", "close"), row("stray", "right")), groupGap);
    const frame = DomFixture.one(menu("scrolling"), ".nol-menu-group-rows").getBoundingClientRect();
    const half = AppearanceFixture.measureLook("row-gap") / 2;
    AppearanceFixture.expectPixels(RowFillFixture.edgesOf(row("scrolling", "open"))[0] - (frame.bottom - half), groupGap);
  };

  beforeEach(async () => {
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(SeparatorHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(async () => {
    await ForcedColorsFixture.resetAsync();
    AppearanceFixture.reset();
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes) {
      it(`parts two groups by the menu's group gap and draws nothing, after a group that scrolls too, in the ${theme.id} theme in ${mode} mode`, async () => {
        AppearanceFixture.apply(theme, mode);
        await fixture.whenStable();
        const [separator] = shown("parted");
        const style = getComputedStyle(separator ?? menu("parted"));

        expect(separator?.getAttribute("role")).toBe("separator");
        expect(separator?.childNodes.length).toBe(0);
        expect([style.backgroundColor, style.backgroundImage, style.borderTopWidth, style.outlineStyle, style.boxShadow]).toEqual(["rgba(0, 0, 0, 0)", "none", "0px", "none", "none"]);
        expectParted();
      });

      it(`draws a line in the middle of the same space under forced colors, in the ${theme.id} theme in ${mode} mode`, async () => {
        AppearanceFixture.apply(theme, mode);
        await ForcedColorsFixture.activateAsync();
        await fixture.whenStable();
        const [separator] = shown("parted");
        const line = (separator ?? menu("parted")).getBoundingClientRect();
        const above = RowFillFixture.edgesOf(row("parted", "others"))[1];
        const below = RowFillFixture.edgesOf(row("parted", "right"))[0];

        expect(getComputedStyle(separator ?? menu("parted")).backgroundColor).toBe(ForcedColorsFixture.resolve("CanvasText"));
        AppearanceFixture.expectPixels(line.height, AppearanceFixture.measureLook("border-width"));
        AppearanceFixture.expectPixels(line.top - above, below - line.bottom);
        expectParted();
      });
    }

  it("takes no space at a menu's start or end, and only once between two rows, under forced colors too", async () => {
    const expectNone = (): void => {
      expect(["parted", "stray", "single", "empty", "scrolling"].map(t => shown(t).length)).toEqual([1, 1, 0, 0, 1]);
      const room = AppearanceFixture.measureLook("menu-padding") + AppearanceFixture.measureLook("border-width");
      for (const [name, last] of [["stray", "right"], ["single", "close"]] as const) {
        const frame = menu(name).getBoundingClientRect();
        AppearanceFixture.expectPixels(row(name, "close").getBoundingClientRect().top - frame.top, room);
        AppearanceFixture.expectPixels(frame.bottom - row(name, last).getBoundingClientRect().bottom, room);
      }
    };

    expectNone();
    await ForcedColorsFixture.activateAsync();
    expectNone();
  });

  it("takes no focus: the arrow keys go over it both ways", async () => {
    row("parted", "close").focus();
    await userEvent.keyboard("{Home}{ArrowDown}");
    expect(document.activeElement).toBe(row("parted", "others"));

    await userEvent.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(row("parted", "right"));

    await userEvent.keyboard("{ArrowUp}");
    expect(document.activeElement).toBe(row("parted", "others"));
  });
});
