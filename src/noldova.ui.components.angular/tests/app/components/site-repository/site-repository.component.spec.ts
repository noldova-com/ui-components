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

import { SiteRepositoryComponent } from "../../../../src/app/components/site-repository/site-repository.component";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { SiteAction } from "../../../../src/app/models/site-action";
import { SiteFact } from "../../../../src/app/models/site-fact";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

const mark = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 44'%3E%3Crect width='30' height='44'/%3E%3C/svg%3E";
const markDark = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 44'%3E%3Crect width='30' height='44' fill='white'/%3E%3C/svg%3E";

@Component({
  imports: [SiteRepositoryComponent],
  template: `
    <nol-site-repository [eyebrow]="eyebrow()" title="Built in the open.\nRead every line." headingId="open-title" [copy]="copy()" [link]="link()" name="noldova-com/product"
      [badge]="badge()" [mark]="mark()" [markDark]="markDark()" heading="Free and open source,\nfrom the first commit." [facts]="facts()" />
  `
})
class SiteRepositoryHostComponent {
  public readonly eyebrow = signal<string | null>("Open source");
  public readonly copy = signal<string | null>("Every line is public, from the first commit, and every change is reviewed and tested before it ships.");
  public readonly link = signal<SiteAction | null>(new SiteAction("View the source", "https://github.com/noldova-com", "arrow_outward"));
  public readonly badge = signal<string | null>("Public");
  public readonly mark = signal<string | null>(mark);
  public readonly markDark = signal<string | null>(markDark);
  public readonly facts = signal<readonly SiteFact[]>([new SiteFact("code", "Apache 2.0"), new SiteFact("desktop_windows", "Windows, macOS and Linux"), new SiteFact("forum", "Issues welcome")]);
}

describe("SiteRepositoryComponent", () => {
  const windowWidth = window.innerWidth;
  const windowHeight = window.innerHeight;
  let fixture: ComponentFixture<SiteRepositoryHostComponent>;

  async function renderAsync(change: (host: SiteRepositoryHostComponent) => void = () => undefined, mode: ThemeMode = ThemeMode.Light): Promise<void> {
    AppearanceFixture.apply(DefaultTheme.theme, mode);
    document.documentElement.setAttribute("data-nol-theme-mode", mode);
    fixture = TestBed.createComponent(SiteRepositoryHostComponent);
    change(fixture.componentInstance);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const repository = (): HTMLElement => DomFixture.one(DomFixture.host(fixture), "nol-site-repository");
  const part = (selector: string): HTMLElement => DomFixture.one(repository(), selector);
  const box = (selector: string): DOMRect => part(selector).getBoundingClientRect();
  const rem = (value: number): number => AppearanceFixture.toPixels(value);
  const color = (mode: ThemeMode, key: string): string => AppearanceFixture.readColor(DefaultTheme.theme, mode, key);
  const shownMarks = (): HTMLImageElement[] => DomFixture.allOf(repository(), ".nol-site-repository-mark", HTMLImageElement).filter(t => getComputedStyle(t).display !== "none");
  // The mark's file loads lazily, and its width follows from the file's proportions.
  const loadedAsync = async (): Promise<void> => {
    await DomChangeFixture.untilAsync(() => expect(shownMarks().every(t => t.naturalWidth > 0)).toBe(true));
  };
  // The card's parts as laid out, before its tilt: measured with the tilt off, then put back.
  const laid = <T>(measure: () => T): T => {
    const card = part(".nol-site-repository-card");
    card.style.transform = "none";
    try {
      return measure();
    } finally {
      card.style.removeProperty("transform");
    }
  };

  afterEach(async () => {
    AppearanceFixture.reset();
    document.documentElement.removeAttribute("data-nol-theme-mode");
    await page.viewport(windowWidth, windowHeight);
  });

  it("is a region named by its title, with the line above, the copy, the link and a card of the repository's name, badge, heading and facts", async () => {
    await renderAsync();

    expect([part("section").getAttribute("aria-labelledby"), part("h2").id, part("h2").innerText, part(".nol-site-eyebrow").textContent?.trim()]).toEqual([
      "open-title", "open-title", "Built in the open.\nRead every line.", "Open source"]);
    expect([part(".nol-site-repository-text").textContent?.trim(), part("a").textContent, part("a").getAttribute("href")]).toEqual([
      "Every line is public, from the first commit, and every change is reviewed and tested before it ships.", "View the sourcearrow_outward", "https://github.com/noldova-com"]);
    expect([part(".nol-site-repository-name").textContent, part(".nol-site-repository-badge").textContent, part("h3").innerText]).toEqual([
      "noldova-com/product", "Public", "Free and open source,\nfrom the first commit."]);
    expect(DomFixture.all(repository(), ".nol-site-repository-fact").map(t => [t.textContent, DomFixture.one(t, ".material-symbols-rounded").getAttribute("aria-hidden")])).toEqual([
      ["codeApache 2.0", "true"], ["desktop_windowsWindows, macOS and Linux", "true"], ["forumIssues welcome", "true"]]);
  });

  it("draws the title, the name and the heading alone when it has nothing else", async () => {
    await renderAsync(t => {
      t.eyebrow.set(null);
      t.copy.set(null);
      t.link.set(null);
      t.badge.set(null);
      t.mark.set(null);
      t.facts.set([]);
    });

    expect([".nol-site-eyebrow", ".nol-site-repository-text", "a", ".nol-site-repository-badge", "img", "ul"].map(t => DomFixture.maybe(repository(), t))).toEqual([null, null, null, null, null, null]);
    expect([part("h2").innerText, part(".nol-site-repository-name").textContent, part("h3").innerText]).toEqual([
      "Built in the open.\nRead every line.", "noldova-com/product", "Free and open source,\nfrom the first commit."]);
  });

  for (const mode of AppearanceFixture.modes) {
    it(`draws the dark mark in dark mode and the mark in light mode, one at a time, 2.75rem tall in its proportions, ${mode}`, async () => {
      await renderAsync(undefined, mode);
      await loadedAsync();
      const shown = shownMarks();
      const glyph = DomFixture.at(shown, 0);

      expect(shown.map(t => [t.getAttribute("src"), t.getAttribute("alt")])).toEqual([[mode === ThemeMode.Dark ? markDark : mark, ""]]);
      AppearanceFixture.expectPixels(glyph.offsetHeight, rem(2.75));
      AppearanceFixture.expectPixels(glyph.offsetWidth, rem(2.75) * 30 / 44);
    });
  }

  it("draws the mark in dark mode when it has no dark mark, and no dark mark without a mark", async () => {
    await renderAsync(t => t.markDark.set(null), ThemeMode.Dark);

    expect(shownMarks().map(t => t.getAttribute("src"))).toEqual([mark]);

    fixture.destroy();
    await renderAsync(t => t.mark.set(null), ThemeMode.Dark);

    expect(DomFixture.maybe(repository(), "img")).toBeNull();
  });

  for (const mode of AppearanceFixture.modes) {
    it(`draws the line above and the link in the accent color, the titles in the title color, the copy muted, and the card on the site's surface with a border, ${mode}`, async () => {
      await renderAsync(undefined, mode);
      const card = getComputedStyle(part(".nol-site-repository-card"));

      expect([getComputedStyle(part(".nol-site-eyebrow")).color, getComputedStyle(part("h2")).color, getComputedStyle(part(".nol-site-repository-text")).color,
        getComputedStyle(part("a")).color, card.backgroundColor, card.borderTopColor, card.borderTopWidth, getComputedStyle(part("h3")).color,
        getComputedStyle(part(".nol-site-repository-fact-icon")).color, getComputedStyle(part(".nol-site-repository-badge")).borderTopColor]).toEqual([
        color(mode, "accent"), color(mode, "setting-title"), color(mode, "text-muted"), color(mode, "accent"), color(mode, "panel"), color(mode, "border"), "1px",
        color(mode, "setting-title"), color(mode, "accent"), color(mode, "input-border")]);
      expect(getComputedStyle(part(".nol-site-repository-name")).fontFamily).toBe(getComputedStyle(part(".nol-site-eyebrow")).fontFamily);
    });

    for (const width of [1280, 375]) {
      it(`sets the copy beside the tilted card, or the straight card under the copy on a phone, at ${width} pixels, ${mode}`, async () => {
        await page.viewport(width, 900);
        await renderAsync(undefined, mode);
        await loadedAsync();
        const outer = repository().getBoundingClientRect();
        const block = box("section");
        const phone = width < 760;
        const copy = box(".nol-site-repository-copy");
        const card = part(".nol-site-repository-card");
        const { body, bar, glyph, heading, name, badge } = laid(() => ({ body: box(".nol-site-repository-body"), bar: box(".nol-site-repository-bar"),
          glyph: DomFixture.at(shownMarks(), 0).getBoundingClientRect(), heading: box("h3"), name: box(".nol-site-repository-name"), badge: box(".nol-site-repository-badge") }));

        AppearanceFixture.expectPixels(block.width, Math.min(rem(75), outer.width - 2 * rem(phone ? 1.25 : 2.5)));
        AppearanceFixture.expectPixels(copy.left, block.left);
        AppearanceFixture.expectPixels(box("h2").top - box(".nol-site-eyebrow").bottom, Number.parseFloat(getComputedStyle(part(".nol-site-eyebrow")).fontSize));
        AppearanceFixture.expectPixels(box(".nol-site-repository-text").top - box("h2").bottom, Number.parseFloat(getComputedStyle(part("h2")).fontSize) * 0.83);
        AppearanceFixture.expectPixels(heading.top - glyph.bottom, rem(1.4375));
        AppearanceFixture.expectPixels(glyph.left - body.left, phone ? Math.min(rem(1.8125), 0.06 * width) : rem(2.25));
        AppearanceFixture.expectPixels(glyph.top - body.top, phone ? Math.min(rem(1.8125), 0.06 * width) : rem(2.25));
        AppearanceFixture.expectPixels(name.top - bar.top, rem(1.0625));
        AppearanceFixture.expectPixels(bar.right - badge.right, rem(1.375));
        AppearanceFixture.expectPixels(Number.parseFloat(getComputedStyle(part("h3")).fontSize), rem(1.8125));
        if (phone) {
          expect(getComputedStyle(card).transform).toBe("none");
          AppearanceFixture.expectPixels(card.getBoundingClientRect().top - copy.bottom, rem(2.4375));
          AppearanceFixture.expectPixels(card.getBoundingClientRect().width, block.width);
        } else {
          // Rotated a degree against the clock: the matrix's sine is that of -1 degree.
          const matrix = new DOMMatrix(getComputedStyle(card).transform);
          AppearanceFixture.expectPixels(matrix.b * 1000, Math.sin(-Math.PI / 180) * 1000);
          // Two equal columns, the card's unrotated width the copy's, a gap apart.
          AppearanceFixture.expectPixels(copy.width, (block.width - rem(6.875)) / 2);
          AppearanceFixture.expectPixels(card.offsetWidth, copy.width);
        }
      });
    }
  }
});
