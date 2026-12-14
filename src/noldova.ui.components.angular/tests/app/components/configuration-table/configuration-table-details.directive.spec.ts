/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { page } from "vitest/browser";

import "@noldova/context.core";

import { ConfigurationTableDetailsDirective } from "../../../../src/app/components/configuration-table/configuration-table-details.directive";
import { ConfigurationTableShareDirective } from "../../../../src/app/components/configuration-table/configuration-table-share.directive";
import { ConfigurationTableComponent } from "../../../../src/app/components/configuration-table/configuration-table.component";
import { ConfigurationTableDirective } from "../../../../src/app/components/configuration-table/configuration-table.directive";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import type { Theme } from "../../../../src/app/models/theme";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { PointerFixture } from "../../../../src/testing/services/pointer-fixture";
import { ConfigurationTableDetailsHostComponent } from "../../../fixtures/configuration-table-details-host.component";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";

@Component({
  imports: [ConfigurationTableComponent, ConfigurationTableDetailsDirective, ConfigurationTableDirective, ConfigurationTableShareDirective],
  template: `
    <nol-configuration-table style="width: 20rem" label="Templates">
      <table nolConfigurationTable>
        <thead><tr><th scope="col" [nolConfigurationTableShare]="1">Name</th><th scope="col" [nolConfigurationTableShare]="2">Used for</th></tr></thead>
        <tbody>
          <tr class="open"><td>Weekly note</td><td>Mondays</td></tr>
          <tr class="details" nolConfigurationTableDetails><td colspan="2">{{ token }}</td></tr>
        </tbody>
      </table>
    </nol-configuration-table>
  `
})
class SharedDetailsHostComponent {
  public readonly token: string = "0123456789abcdef".repeat(16);
}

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

  const pixelsAsync = async (element: HTMLElement): Promise<ImageData> => {
    const image = new Image();
    image.src = `data:image/png;base64,${await page.screenshot({ element, save: false })}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d") as CanvasRenderingContext2D;
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, image.width, image.height);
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

  for (const mode of AppearanceFixture.modes)
    for (const headed of [true, false])
      it(`ends the band square at its four corners, the lines above and below it as long as the band, with${headed ? "" : "out"} a heading row, the pointer on any row, in ${mode} mode`, async () => {
        await renderAsync(DefaultTheme.theme, mode);
        const host = DomFixture.host(fixture);
        if (!headed)
          find("thead").remove();
        const table = find("table").getBoundingClientRect();
        const origin = host.getBoundingClientRect();
        const room = AppearanceFixture.measureLook("space-2");

        for (const [hovered, rows] of [[null, [".open", ".details"]], [".above", [".above"]], [".details", [".open", ".details"]], [".below", [".below"]]] as const) {
          if (!Object.isNull(hovered)) {
            await PointerFixture.hoverAsync(find(`${hovered} td`), { isForced: true });
            expect(find(hovered).matches(":hover")).toBe(true);
          }
          const image = await pixelsAsync(host);
          const scale = image.width / origin.width;
          const colorAt = (x: number, y: number): string => {
            const at = (y * image.width + Math.round((x - origin.left) * scale)) * 4;
            return [...image.data.slice(at, at + 3)].join(" ");
          };
          const uneven = [find(rows[0]).getBoundingClientRect().top, find(rows.at(-1) as string).getBoundingClientRect().bottom].flatMap(edge => {
            const middle = Math.round((edge - origin.top) * scale);
            return [-2, -1, 0, 1, 2].map(t => middle + t)
              .filter(t => new Set([table.left - room / 2, table.left + room, table.right - room, table.right + room / 2].map(u => colorAt(u, t))).size > 1);
          });

          expect(uneven.length, `Rows of pixels that differ across the band's edges with the pointer on ${hovered ?? "nothing"}`).toBe(0);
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

  it("breaks one long word of the details inside the band, in a table whose columns have shares", async () => {
    AppearanceFixture.apply();
    const shared = TestBed.createComponent(SharedDetailsHostComponent);
    await shared.whenStable();
    const host = DomFixture.host(shared);
    const cell = DomFixture.one(host, ".details td");
    const text = document.createRange();
    text.selectNodeContents(cell);

    expect(text.getClientRects().length).toBeGreaterThan(1);
    expect(text.getBoundingClientRect().right).toBeLessThanOrEqual(cell.getBoundingClientRect().right + 0.5);
    AppearanceFixture.expectPixels(DomFixture.one(host, "table").getBoundingClientRect().width, AppearanceFixture.toPixels(20));
  });

  for (const mode of AppearanceFixture.modes)
    for (const isFirst of [false, true])
      it(`draws one solid Highlight line around an open row and its details, with no fill and none between them, the pointer on them or not, ${isFirst ? "the first row of a table without a heading" : "between other rows"}, under forced colors in ${mode} mode`, async () => {
        await renderAsync(DefaultTheme.theme, mode);
        if (isFirst)
          for (const row of ["thead", ".above"])
            find(row).remove();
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
