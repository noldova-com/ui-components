/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type ComponentFixture, TestBed } from "@angular/core/testing";

import "@noldova/context.core";

import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import type { Theme } from "../../../../src/app/models/theme";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { PointerFixture } from "../../../../src/testing/services/pointer-fixture";
import { ConfigurationTableDetailsHostComponent } from "../../../fixtures/configuration-table-details-host.component";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";

describe("ConfigurationTableDetailsDirective", () => {
  let fixture: ComponentFixture<ConfigurationTableDetailsHostComponent>;

  async function renderAsync(theme: Theme = DefaultTheme.theme, mode: ThemeMode = ThemeMode.Light): Promise<void> {
    AppearanceFixture.apply(theme, mode);
    fixture = TestBed.createComponent(ConfigurationTableDetailsHostComponent);
    DomFixture.host(fixture).style.cssText = "display: block; padding: 1rem";
    await fixture.whenStable();
  }

  const find = (selector: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), selector);
  const cells = (row: string): HTMLElement[] => [...find(row).children] as HTMLElement[];
  const strip = (cell: HTMLElement, pseudo: string): number[] => {
    const box = cell.getBoundingClientRect();
    const style = getComputedStyle(cell, pseudo);
    const left = box.left + Number.parseFloat(style.left);
    const top = box.top + Number.parseFloat(style.top);
    return [left, left + Number.parseFloat(style.width), top, top + Number.parseFloat(style.height)];
  };
  const band = (row: string): number[] => {
    const all = cells(row);
    const [left = 0, , top = 0, bottom = 0] = strip(all[0] as HTMLElement, "::before");
    return [left, strip(all.at(-1) as HTMLElement, "::after")[1] ?? 0, top, bottom];
  };
  const colors = (row: string): string[] => {
    const all = cells(row);
    return [...new Set([...all.map(t => getComputedStyle(t).backgroundColor), getComputedStyle(all[0] as HTMLElement, "::before").backgroundColor,
      getComputedStyle(all.at(-1) as HTMLElement, "::after").backgroundColor])];
  };

  afterEach(async () => {
    AppearanceFixture.reset();
    await ForcedColorsFixture.resetAsync();
  });

  for (const theme of AppearanceFixture.themes)
    for (const mode of AppearanceFixture.modes)
      it(`shows an open row and its details as one band in the selected color, half a rem past both ends of the table, the pointer on either or not, in the ${theme.id} theme in ${mode} mode`, async () => {
        await renderAsync(theme, mode);
        const selected = AppearanceFixture.readColor(theme, mode, "selected");
        const table = find("table").getBoundingClientRect();
        const room = AppearanceFixture.measureLook("space-2");

        for (const hovered of [null, ".open", ".details"]) {
          if (!Object.isNull(hovered)) {
            await PointerFixture.hoverAsync(find(`${hovered} td`), { isForced: true });
            expect(find(hovered).matches(":hover")).toBe(true);
          }
          const open = band(".open");
          const details = band(".details");

          expect([colors(".open"), colors(".details"), getComputedStyle(cells(".open")[0] as HTMLElement).borderBottomColor]).toEqual([[selected], [selected], selected]);
          for (const [left = 0, right = 0] of [open, details]) {
            AppearanceFixture.expectPixels(left, table.left - room);
            AppearanceFixture.expectPixels(right, table.right + room);
          }
          expect(open[3]).toBeGreaterThanOrEqual((details[2] ?? 0) - 0.5);
          expect([colors(".above"), colors(".below")]).toEqual([["rgba(0, 0, 0, 0)"], ["rgba(0, 0, 0, 0)"]]);
        }
      });

  it("gives the row its own look back once its details are gone", async () => {
    await renderAsync();
    fixture.componentInstance.isOpen.set(false);
    await fixture.whenStable();

    expect(colors(".open")).toEqual(["rgba(0, 0, 0, 0)"]);
    expect(getComputedStyle(cells(".open")[0] as HTMLElement).borderBottomColor).toBe(getComputedStyle(cells(".above")[0] as HTMLElement).borderBottomColor);
  });

  it("wraps the details inside the table's width, three quarters of a rem from the band's top and bottom, and never widens the table", async () => {
    await renderAsync();
    const table = find("table").getBoundingClientRect();
    const { paddingTop, paddingBottom, whiteSpace } = getComputedStyle(cells(".details")[0] as HTMLElement);
    fixture.componentInstance.isOpen.set(false);
    await fixture.whenStable();
    const closed = find("table").getBoundingClientRect();

    expect([paddingTop, paddingBottom, whiteSpace]).toEqual([`${AppearanceFixture.measureLook("space-3")}px`, `${AppearanceFixture.measureLook("space-3")}px`, "normal"]);
    AppearanceFixture.expectPixels(table.width, closed.width);
  });

  for (const mode of AppearanceFixture.modes)
    it(`draws one solid Highlight line around an open row and its details, with no fill and none between them, the pointer on them or not, under forced colors in ${mode} mode`, async () => {
      await renderAsync(DefaultTheme.theme, mode);
      await ForcedColorsFixture.activateAsync();
      const line = `${AppearanceFixture.measureLook("border-width")}px solid ${ForcedColorsFixture.resolve("Highlight")}`;
      const sides = (row: string): string[] => {
        const style = getComputedStyle(cells(row)[0] as HTMLElement, "::before");
        return [[style.borderTopWidth, style.borderTopStyle, style.borderTopColor], [style.borderRightWidth, style.borderRightStyle, style.borderRightColor],
          [style.borderBottomWidth, style.borderBottomStyle, style.borderBottomColor], [style.borderLeftWidth, style.borderLeftStyle, style.borderLeftColor]]
          .map(t => t[0] === "0px" ? "none" : t.join(" "));
      };

      for (const isHovered of [false, true]) {
        if (isHovered)
          for (const row of [".open", ".details"])
            find(row).setAttribute("data-nol-state", "Hover");

        expect([sides(".open"), sides(".details")]).toEqual([[line, line, "none", line], ["none", line, line, line]]);
        for (const row of [".open", ".details"]) {
          const style = getComputedStyle(cells(row)[0] as HTMLElement, "::before");
          expect([style.outlineStyle, style.backgroundColor.endsWith(", 0)"), getComputedStyle(cells(row).at(-1) as HTMLElement, "::after").content]).toEqual(["none", true, "none"]);
        }
        expect(getComputedStyle(cells(".open")[0] as HTMLElement).borderBottomColor).toBe(ForcedColorsFixture.resolve("Canvas"));
      }
    });
});
