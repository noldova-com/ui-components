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

@Component({
  imports: [ConfigurationTableComponent, ConfigurationTableDetailsDirective, ConfigurationTableDirective],
  template: `
    <nol-configuration-table style="width: 30rem" label="Templates">
      <table nolConfigurationTable>
        <tbody>
          <tr class="open"><td>Weekly note</td><td>Mondays</td></tr>
          <tr class="details" nolConfigurationTableDetails><td colspan="2">
            <nol-configuration-table label="Parts">
              <table nolConfigurationTable>
                <tbody>
                  <tr class="inner"><td>Goals</td><td>First</td></tr>
                  <tr class="inner-other"><td>Days</td><td>Second</td></tr>
                </tbody>
              </table>
            </nol-configuration-table>
          </td></tr>
        </tbody>
      </table>
    </nol-configuration-table>
  `
})
class NestedTableHostComponent {}

describe("ConfigurationTableDetailsDirective", () => {
  let fixture: ComponentFixture<ConfigurationTableDetailsHostComponent>;

  async function renderAsync(theme: Theme = DefaultTheme.theme, mode: ThemeMode = ThemeMode.Light): Promise<void> {
    AppearanceFixture.apply(theme, mode);
    fixture = TestBed.createComponent(ConfigurationTableDetailsHostComponent);
    DomFixture.host(fixture).style.cssText = "display: block; padding: 1rem";
    await fixture.whenStable();
  }

  const find = (selector: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), selector);
  const clear = "rgba(0, 0, 0, 0)";
  const cells = (row: string): HTMLElement[] => [...find(row).children] as HTMLElement[];
  const band = (row: string): number[] => {
    const box = find(row).getBoundingClientRect();
    const style = getComputedStyle(cells(row)[0] as HTMLElement, "::before");
    const left = box.left + Number.parseFloat(style.left);
    const top = box.top + Number.parseFloat(style.top);
    return [left, left + Number.parseFloat(style.width), top, top + Number.parseFloat(style.height)];
  };
  const fills = (row: string): string[] => {
    const style = getComputedStyle(cells(row)[0] as HTMLElement, "::before");
    return [style.content === "none" ? "none" : style.backgroundColor, ...new Set(cells(row).map(t => getComputedStyle(t).backgroundColor))];
  };
  const corners = (row: string): number[] => {
    const style = getComputedStyle(cells(row)[0] as HTMLElement, "::before");
    return [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius].map(t => Number.parseFloat(t));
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
        const corner = AppearanceFixture.measureLook("radius-medium");
        const gap = AppearanceFixture.measureLook("row-gap");
        const table = find("table").getBoundingClientRect();
        const room = AppearanceFixture.measureLook("space-2");

        for (const hovered of [null, ".open", ".details"]) {
          if (!Object.isNull(hovered)) {
            await PointerFixture.hoverAsync(find(`${hovered} td`), { isForced: true });
            expect(find(hovered).matches(":hover")).toBe(true);
          }
          const open = band(".open");
          const details = band(".details");

          expect([fills(".open"), fills(".details")]).toEqual([[selected, clear], [selected, clear]]);
          for (const [index, size] of [corner, corner, 0, 0, 0, 0, corner, corner].entries())
            AppearanceFixture.expectPixels([...corners(".open"), ...corners(".details")][index] ?? -1, size);
          for (const [left = 0, right = 0] of [open, details]) {
            AppearanceFixture.expectPixels(left, table.left - room);
            AppearanceFixture.expectPixels(right, table.right + room);
          }
          AppearanceFixture.expectPixels(open[2] ?? 0, find(".open").getBoundingClientRect().top + gap / 2);
          AppearanceFixture.expectPixels(open[3] ?? 0, details[2] ?? 0);
          AppearanceFixture.expectPixels(details[3] ?? 0, find(".details").getBoundingClientRect().bottom - gap / 2);
          expect([fills(".above"), fills(".below")]).toEqual([["none", clear], ["none", clear]]);
        }
      });

  for (const mode of AppearanceFixture.modes)
    it(`paints the band without a break from the open row to its details and leaves the gap between two rows' fills free beside a hovered row, in ${mode} mode`, async () => {
      await renderAsync(DefaultTheme.theme, mode);
      const host = DomFixture.host(fixture);
      find(".above").setAttribute("data-nol-state", "Hover");
      await fixture.whenStable();
      const origin = host.getBoundingClientRect();
      const [left = 0, right = 0, openTop = 0, openBottom = 0] = band(".open");
      const aboveBottom = band(".above")[3] ?? 0;
      const image = await pixelsAsync(host);
      const scale = image.width / origin.width;
      const colorAt = (x: number, y: number): string => {
        const at = (Math.floor((y - origin.top) * scale) * image.width + Math.floor((x - origin.left) * scale)) * 4;
        return [...image.data.slice(at, at + 3)].join(" ");
      };
      const columns = [left + 1, left + 4, right - 4, right - 1];
      const inside = colorAt(left + 4, (openTop + openBottom) / 2);
      const outside = colorAt(left - 4, (openTop + openBottom) / 2);

      expect(inside).not.toBe(outside);
      expect(columns.flatMap(x => [-2, -1, 0, 1, 2].map(y => colorAt(x, openBottom + y))).filter(t => t !== inside)).toEqual([]);
      AppearanceFixture.expectPixels(openTop - aboveBottom, AppearanceFixture.measureLook("row-gap"));
      expect(colorAt((left + right) / 2, (openTop + aboveBottom) / 2)).toBe(outside);
    });

  it("gives the row its own look back once its details are gone", async () => {
    await renderAsync();
    fixture.componentInstance.isOpen.set(false);
    await fixture.whenStable();

    expect(fills(".open")).toEqual(["none", clear]);
  });

  for (const isForced of [false, true])
    it(`gives a table inside an open row's details no band of the row around it, and a hovered row there its own whole band${isForced ? ", under forced colors" : ""}`, async () => {
      AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light);
      if (isForced)
        await ForcedColorsFixture.activateAsync();
      const nested = TestBed.createComponent(NestedTableHostComponent);
      await nested.whenStable();
      const row = (name: string): HTMLElement => DomFixture.one(DomFixture.host(nested), name);
      const bandOf = (name: string): CSSStyleDeclaration => getComputedStyle(DomFixture.one(row(name), "td"), "::before");
      const before = [bandOf(".open").content, bandOf(".details").content, bandOf(".inner").content, bandOf(".inner-other").content];

      row(".inner").setAttribute("data-nol-state", "Hover");
      const own = bandOf(".inner");

      expect(before).toEqual(['""', '""', "none", "none"]);
      expect([own.content, bandOf(".inner-other").content, own.outlineStyle, own.borderTopStyle, own.borderBottomStyle])
        .toEqual(['""', "none", isForced ? "dashed" : "none", "none", "none"]);
      for (const corner of [own.borderTopLeftRadius, own.borderTopRightRadius, own.borderBottomRightRadius, own.borderBottomLeftRadius])
        AppearanceFixture.expectPixels(Number.parseFloat(corner), AppearanceFixture.measureLook("radius-medium"));
      for (const edge of [own.top, own.bottom])
        AppearanceFixture.expectPixels(Number.parseFloat(edge), AppearanceFixture.measureLook("row-gap") / 2);
      if (!isForced)
        expect(own.backgroundColor).toBe(AppearanceFixture.readColor(DefaultTheme.theme, ThemeMode.Light, "hover"));
    });

  it("draws no line under forced colors around a row that is neither hovered nor open, also when an app paints a band there itself", async () => {
    await renderAsync();
    await ForcedColorsFixture.activateAsync();
    const own = document.head.appendChild(document.createElement("style"));
    own.textContent = ".nol-configuration-table-grid > tbody > .above > td:first-child::before { content: \"\"; }";
    const lines = (): string[] => {
      const style = getComputedStyle(cells(".above")[0] as HTMLElement, "::before");
      return [style.content, style.outlineStyle, style.borderTopStyle, style.borderBottomStyle];
    };
    const resting = lines();
    find(".above").setAttribute("data-nol-state", "Hover");
    const hovered = lines();
    own.remove();

    expect([resting, hovered]).toEqual([['""', "none", "none", "none"], ['""', "dashed", "none", "none"]]);
  });

  it("names no cell after a :has(), which would make the browser style every table cell of the window again with each change under any :has()", async () => {
    await renderAsync();
    const selectorsOf = (rules: CSSRuleList): string[] => [...rules].flatMap(t => t instanceof CSSStyleRule ? [t.selectorText] : t instanceof CSSMediaRule ? selectorsOf(t.cssRules) : []);
    const selectors = [...document.styleSheets].flatMap(t => selectorsOf(t.cssRules)).filter(t => t.includes("nol-configuration-table-grid"));

    expect(selectors.filter(t => t.includes(":has(")).length).toBeGreaterThan(0);
    expect(selectors.filter(t => /:has\(.*\b(td|th)\b/s.test(t))).toEqual([]);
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
