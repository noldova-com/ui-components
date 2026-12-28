/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { GalleryPanelCardComponent } from "../../../../src/app/components/gallery/gallery-panel-card.component";
import { GallerySitePartsComponent } from "../../../../src/app/components/gallery/gallery-site-parts.component";
import { GalleryToolbarButtonComponent } from "../../../../src/app/components/gallery/gallery-toolbar-button.component";
import { GalleryTreeComponent } from "../../../../src/app/components/gallery/gallery-tree.component";
import { GalleryVirtualListComponent } from "../../../../src/app/components/gallery/gallery-virtual-list.component";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { Resources } from "../../../../src/resources";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { GalleryFixture } from "../../../fixtures/gallery.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";

describe("GalleryNavigationComponent's specimens", () => {
  let fixture: ComponentFixture<unknown>;

  afterEach(() => {
    AppearanceFixture.reset();
  });

  it("lets the Gallery's tree be rearranged: Alt with an arrow key moves the focused row, and the tree shows the new order", async () => {
    fixture = await GalleryFixture.showSectionAsync(GalleryTreeComponent);
    const tree = DomFixture.one(DomFixture.host(fixture), "nol-tree");
    const labels = (): (string | null | undefined)[] => [...tree.querySelectorAll("[role=treeitem] .nol-tree-label")].map(t => t.textContent);
    const notes = DomFixture.present([...tree.querySelectorAll<HTMLElement>("[role=treeitem]")].find(t => t.querySelector(".nol-tree-label")?.textContent === "Notes"));
    const before = labels();

    notes.focus();
    await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
    await fixture.whenStable();

    expect([before.indexOf("Notes"), labels().indexOf("Notes")]).toEqual([3, 0]);
  });

  it("shows the Gallery's tree spaced densely by its inputs, with a first row that keeps its own height and gap", async () => {
    fixture = await GalleryFixture.showSectionAsync(GalleryTreeComponent);
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const cell = DomFixture.one(DomFixture.host(fixture), 'nol-gallery-cell[aria-label="Spacing"]');
    const boxes = [...cell.querySelectorAll<HTMLElement>("[role=treeitem]")].map(t => t.getBoundingClientRect());
    function inRem(pixels: number): number {
      return Math.round(pixels / rem * 1000) / 1000;
    }

    expect(boxes.map(t => inRem(t.height))).toEqual([2, 1.5, 1.5]);
    expect(boxes.slice(1).map((t, i) => inRem(t.top - (boxes[i]?.bottom ?? 0)))).toEqual([0.5, 0.125]);
  });

  it("shows a list of 10,000 items that renders only the rows around its view, the same list with inset options, a list still loading and a list whose reads fail", async () => {
    const time = new TestTimeSource();
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: time }] });
    fixture = await GalleryFixture.showSectionAsync(GalleryVirtualListComponent);
    const list = (caption: string): HTMLElement | null => DomFixture.host(fixture).querySelector(
      `.nol-gallery-specimen[aria-label="Virtual list"] nol-gallery-cell[aria-label="${caption}"] nol-virtual-list`);
    await DomChangeFixture.untilAsync(() => expect([!Object.isNullOrUndefined(list("Default")?.querySelector("[role=option]")),
      list("Loading")?.querySelector("[role=listbox]")?.getAttribute("aria-busy"),
      !Object.isNullOrUndefined(list("Error")?.querySelector(".nol-virtual-list-failure"))]).toEqual([true, "true", true]));
    time.advance(Resources.lateSpinnerDelay);
    await fixture.whenStable();
    const [items, loading, failing] = [list("Default"), list("Loading"), list("Error")];
    const options = [...DomFixture.present(items).querySelectorAll("[role=option]")];

    expect([options[0]?.textContent, options[0]?.getAttribute("aria-setsize"), options.length < 60, options[2]?.getAttribute("aria-selected")]).toEqual(["Item 1", "10000", true, "true"]);
    expect([loading?.querySelector(".nol-virtual-list-status")?.textContent?.trim(), loading?.querySelector("[role=listbox]")?.getAttribute("aria-label")]).toEqual(["Loading…", "Gallery items"]);
    expect(failing?.querySelector(".nol-virtual-list-failure button")?.textContent).toBe("Retry");
    expect([options[0]?.classList.contains("nol-virtual-list-option-inset"), list("Inset")?.querySelector("[role=option][aria-selected=true]")?.classList.contains("nol-virtual-list-option-inset")]).toEqual([false, true]);
  });

  it("keeps the site parts' four specimens apart by the section's gap, as every other specimen of the section", async () => {
    fixture = await GalleryFixture.showSectionAsync(GallerySitePartsComponent);
    const host = DomFixture.host(fixture);
    const probe = host.appendChild(document.createElement("div"));
    probe.style.height = "var(--nol-space-6)";
    const rem = (pixels: number): number => pixels / parseFloat(getComputedStyle(document.documentElement).fontSize);
    const gap = rem(probe.getBoundingClientRect().height);
    probe.remove();
    const boxes = DomFixture.all(host, ".nol-gallery-specimen").map(t => t.getBoundingClientRect());

    expect([boxes.length, gap]).toEqual([4, 1.5]);
    for (const [index, box] of boxes.slice(1).entries())
      expect(rem(box.top - (boxes[index]?.bottom ?? box.top))).toBeCloseTo(gap, 2);
  });

  for (const mode of AppearanceFixture.modes)
    it(`shows a busy toolbar button with its spinner centred in place of its glyph, in ${mode}`, async () => {
      fixture = await GalleryFixture.showSectionAsync(GalleryToolbarButtonComponent);
      AppearanceFixture.apply(DefaultTheme.theme, mode);
      const busy = GalleryFixture.busyControls(fixture.nativeElement).filter(t => t.matches(".nol-toolbar-button"));

      expect(busy.map(t => [t.closest("nol-gallery-cell")?.getAttribute("aria-label"), t.getAttribute("aria-label")])).toEqual([["Busy", "Button"]]);
      for (const control of busy)
        GalleryFixture.expectSpinnerCentred(control);
    });

  for (const theme of AppearanceFixture.themes)
    for (const mode of AppearanceFixture.modes)
      it(`shows a clear panel card on a ground that no other surface has, in the ${theme.id} theme in ${mode} mode`, async () => {
        fixture = await GalleryFixture.showSectionAsync(GalleryPanelCardComponent);
        AppearanceFixture.apply(theme, mode);
        const card = (caption: string): HTMLElement => DomFixture.present(DomFixture.host(fixture).querySelector<HTMLElement>(`nol-gallery-cell[aria-label="${caption}"] nol-panel-card`));
        const color = (element: Element): string => getComputedStyle(element).backgroundColor;

        const clear = card("Clear surface");
        const ground = color(DomFixture.present(clear.parentElement));

        expect(color(clear)).toBe("rgba(0, 0, 0, 0)");
        expect([color(card("Shell surface")), color(card("Panel surface")), "rgba(0, 0, 0, 0)"]).not.toContain(ground);
      });

  for (const theme of AppearanceFixture.themes)
    for (const mode of AppearanceFixture.modes)
      for (const width of ["60rem", "8rem"])
        it(`keeps the clear panel card's ground in its cell and the card inside its padding at ${width}, in the ${theme.id} theme in ${mode} mode`, async () => {
          fixture = await GalleryFixture.showSectionAsync(GalleryPanelCardComponent);
          AppearanceFixture.apply(theme, mode);
          const host = DomFixture.host(fixture);
          host.style.display = "block";
          host.style.width = width;
          const cell = DomFixture.present(host.querySelector<HTMLElement>("nol-gallery-cell[aria-label=\"Clear surface\"]"));
          const card = DomFixture.present(cell.querySelector<HTMLElement>("nol-panel-card"));
          const ground = DomFixture.present(card.parentElement);
          const [outer, middle, inner] = [cell, ground, card].map(t => t.getBoundingClientRect());
          const padding = parseFloat(getComputedStyle(ground).paddingLeft);

          expect(padding).toBeGreaterThan(0);
          expect([middle?.left, middle?.right]).toEqual([outer?.left, outer?.right]);
          for (const [edge, sign] of [["left", 1], ["top", 1], ["right", -1], ["bottom", -1]] as const)
            expect(((inner?.[edge] ?? 0) - (middle?.[edge] ?? 0)) * sign, edge).toBeCloseTo(padding, 1);
          expect(card.scrollWidth).toBeLessThanOrEqual(card.clientWidth);
        });
});
