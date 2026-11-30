/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { page } from "vitest/browser";

import { SiteStripItemComponent } from "../../../../src/app/components/site-strip/site-strip-item.component";
import { SiteStripComponent } from "../../../../src/app/components/site-strip/site-strip.component";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { SiteMark } from "../../../../src/app/models/site-mark";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

const mask = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='12'/%3E%3C/svg%3E";
const light = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 20'%3E%3Crect width='40' height='20'/%3E%3C/svg%3E";
const dark = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 20'%3E%3Crect width='40' height='20' fill='white'/%3E%3C/svg%3E";

@Component({
  imports: [SiteStripComponent, SiteStripItemComponent],
  template: `
    <nol-site-strip title="Works with the agents you use" headingId="strip-title" [note]="note()">
      <nol-site-strip-item name="Git" [mask]="mask" />
      <nol-site-strip-item name="Agent" [mark]="mark()" />
      <nol-site-strip-item name="Drawn"><svg class="drawn" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" /></svg></nol-site-strip-item>
      <nol-site-strip-item [name]="plain()" />
    </nol-site-strip>
  `
})
class SiteStripHostComponent {
  public readonly mask: string = mask;
  public readonly mark = signal<SiteMark | null>(new SiteMark(light, dark, 40, 20));
  public readonly note = signal<string | null>("Names and marks belong to their owners.");
  public readonly plain = signal<string>("Plain");
}

describe("SiteStripComponent", () => {
  const windowWidth = window.innerWidth;
  const windowHeight = window.innerHeight;
  let fixture: ComponentFixture<SiteStripHostComponent>;

  async function renderAsync(change: (host: SiteStripHostComponent) => void = () => undefined, mode: ThemeMode = ThemeMode.Light): Promise<void> {
    AppearanceFixture.apply(DefaultTheme.theme, mode);
    document.documentElement.setAttribute("data-nol-theme-mode", mode);
    fixture = TestBed.createComponent(SiteStripHostComponent);
    change(fixture.componentInstance);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const strip = (): HTMLElement => DomFixture.one(DomFixture.host(fixture), "nol-site-strip");
  const part = (selector: string): HTMLElement => DomFixture.one(strip(), selector);
  const items = (): HTMLElement[] => DomFixture.all(strip(), "nol-site-strip-item");
  const item = (index: number): HTMLElement => DomFixture.at(items(), index);
  const box = (element: Element): DOMRect => element.getBoundingClientRect();
  const rem = (value: number): number => AppearanceFixture.toPixels(value);
  const color = (mode: ThemeMode, key: string): string => AppearanceFixture.readColor(DefaultTheme.theme, mode, key);
  const middle = (rect: DOMRect): number => rect.left + rect.width / 2;
  // The size a custom property's font size comes to.
  const fontOf = (value: string): number => {
    const probe = document.createElement("span");
    probe.style.fontSize = value;
    strip().append(probe);
    const size = Number.parseFloat(getComputedStyle(probe).fontSize);
    probe.remove();
    return size;
  };
  const shownMarks = (index: number): HTMLElement[] => DomFixture.all(item(index), ".nol-site-strip-mark").filter(t => getComputedStyle(t).display !== "none");

  afterEach(async () => {
    AppearanceFixture.reset();
    document.documentElement.removeAttribute("data-nol-theme-mode");
    await page.viewport(windowWidth, windowHeight);
  });

  it("is a region named by its title, with a list of the names and the note under them", async () => {
    await renderAsync();

    expect([part("section").getAttribute("aria-labelledby"), part("h2").id, part("h2").textContent?.trim()]).toEqual(["strip-title", "strip-title", "Works with the agents you use"]);
    expect([part(".nol-site-strip-names").getAttribute("role"), items().map(t => [t.getAttribute("role"), t.innerText.trim()])]).toEqual(["list", [
      ["listitem", "Git"], ["listitem", "Agent"], ["listitem", "Drawn"], ["listitem", "Plain"]]]);
    expect(part(".nol-site-strip-note").textContent?.trim()).toBe("Names and marks belong to their owners.");
  });

  it("draws no note when it has none", async () => {
    await renderAsync(t => t.note.set(null));

    expect(DomFixture.maybe(strip(), "p")).toBeNull();
  });

  it("draws a mask's mark in the name's color, 1.5rem square, hidden from assistive technology, before the name", async () => {
    await renderAsync();
    const mark = DomFixture.one(item(0), ".nol-site-strip-mask");
    const style = getComputedStyle(mark);

    expect([style.maskImage, style.backgroundColor, mark.getAttribute("aria-hidden")]).toEqual([`url("${mask}")`, getComputedStyle(item(0)).color, "true"]);
    AppearanceFixture.expectPixels(box(mark).width, rem(1.5));
    AppearanceFixture.expectPixels(box(mark).height, rem(1.5));
    AppearanceFixture.expectPixels(box(DomFixture.one(item(0), ".nol-site-strip-name")).left - box(mark).right, rem(0.6));
  });

  for (const mode of AppearanceFixture.modes) {
    it(`draws an image mark's file for the mode, at its height and in its proportions, with no text alternative, ${mode}`, async () => {
      await renderAsync(undefined, mode);
      const shown = shownMarks(1);
      const mark = box(DomFixture.at(shown, 0));

      expect(shown.map(t => [t.getAttribute("src"), t.getAttribute("alt")])).toEqual([[mode === ThemeMode.Dark ? dark : light, ""]]);
      AppearanceFixture.expectPixels(mark.height, rem(1.5));
      AppearanceFixture.expectPixels(mark.width, rem(3));
    });
  }

  it("draws an image mark at the height it gives", async () => {
    await renderAsync(t => t.mark.set(new SiteMark(light, dark, 40, 20, 2.75)));
    const mark = box(DomFixture.at(shownMarks(1), 0));

    AppearanceFixture.expectPixels(mark.height, rem(2.75));
    AppearanceFixture.expectPixels(mark.width, rem(5.5));
  });

  it("draws a projected mark before the name, and none for a name with no mark", async () => {
    await renderAsync();
    const drawn = DomFixture.oneOf(item(2), ".drawn", SVGSVGElement);

    AppearanceFixture.expectPixels(box(DomFixture.one(item(2), ".nol-site-strip-name")).left - box(drawn).right, rem(0.6));
    expect(DomFixture.all(item(3), "img, .nol-site-strip-mask, svg")).toEqual([]);
  });

  it("wraps a name too long for the strip's width onto lines of its own, within the strip", async () => {
    await page.viewport(320, 800);
    await renderAsync(t => t.plain.set("A tool whose name is far too long for one line of a narrow strip"));
    const block = box(part("section"));
    const name = DomFixture.one(item(3), ".nol-site-strip-name");

    expect(box(item(3)).right).toBeLessThanOrEqual(block.right + 0.5);
    expect(box(item(3)).left).toBeGreaterThanOrEqual(block.left - 0.5);
    // One line of the name is about 1.2 times its size tall, so more than twice its size is two lines or more.
    expect(box(name).height).toBeGreaterThan(2 * Number.parseFloat(getComputedStyle(name).fontSize));
  });

  for (const mode of AppearanceFixture.modes) {
    it(`draws the title and the note muted and the names in the text color, ${mode}`, async () => {
      await renderAsync(undefined, mode);

      expect([getComputedStyle(part("h2")).color, getComputedStyle(item(0)).color, getComputedStyle(part(".nol-site-strip-note")).color]).toEqual([
        color(mode, "text-muted"), color(mode, "text"), color(mode, "text-muted")]);
    });

    for (const width of [1280, 375]) {
      it(`centres the title, the names and the note in the content width, the names in a row that wraps, at ${width} pixels, ${mode}`, async () => {
        await page.viewport(width, 800);
        await renderAsync(undefined, mode);
        const outer = box(strip());
        const block = box(part("section"));
        const phone = width < 760;
        const title = box(part("h2"));
        const names = box(part(".nol-site-strip-names"));
        const note = box(part(".nol-site-strip-note"));
        const first = box(item(0));
        const second = box(item(1));

        AppearanceFixture.expectPixels(block.width, Math.min(rem(75), outer.width - 2 * rem(phone ? 1.25 : 2.5)));
        AppearanceFixture.expectPixels(title.top - block.top, rem(phone ? 4.375 : 6.875));
        AppearanceFixture.expectPixels(block.bottom, note.bottom);
        AppearanceFixture.expectPixels(names.top - title.bottom, rem(1.5625));
        AppearanceFixture.expectPixels(note.top - names.bottom, rem(1.5));
        for (const rect of [title, note]) {
          AppearanceFixture.expectPixels(middle(rect), middle(block));
        }
        AppearanceFixture.expectPixels(Number.parseFloat(getComputedStyle(part("h2")).fontSize), fontOf("var(--nol-site-text-small)"));
        AppearanceFixture.expectPixels(Number.parseFloat(getComputedStyle(part(".nol-site-strip-note")).fontSize), fontOf("var(--nol-site-text-small)"));
        AppearanceFixture.expectPixels(Number.parseFloat(getComputedStyle(item(0)).fontSize), phone ? fontOf("var(--nol-site-text-large)") : rem(1.4375));
        if (first.top === second.top) {
          AppearanceFixture.expectPixels(second.left - first.right, rem(phone ? 1.5 : 3.75));
        }
        // The rows of names are centred: the space left of the first name is the space right of the last name on its row,
        // a row's names sharing their vertical middle, as a name with no mark is shorter.
        const row = items().map(t => box(t)).filter(t => Math.abs(t.top + t.height / 2 - (first.top + first.height / 2)) < 1);
        AppearanceFixture.expectPixels(DomFixture.at(row, 0).left - block.left, block.right - DomFixture.at(row, row.length - 1).right);
      });
    }
  }
});
