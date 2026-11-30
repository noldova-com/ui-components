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

import { SiteHeaderComponent } from "../../../../src/app/components/site-header/site-header.component";
import { SiteSearchDirective } from "../../../../src/app/components/site-header/site-search.directive";
import { SiteWordmarkSize } from "../../../../src/app/enums/site-wordmark-size";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { ResizeTokens } from "../../../../src/app/models/resize-tokens";
import { SiteLink } from "../../../../src/app/models/site-link";
import { SiteSocialLink } from "../../../../src/app/models/site-social-link";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { RecordingResizeObserversFixture } from "../../../fixtures/recording-resize-observers.fixture";

const formatWordmark = (width: number, height: number): string =>
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width} ${height}'%3E%3Crect width='${width}' height='${height}'/%3E%3C/svg%3E`;
const icon = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Crect width='1' height='1'/%3E%3C/svg%3E";
const social = [new SiteSocialLink("GitHub", "#github", icon), new SiteSocialLink("X", "#x", icon)];

// A site's header: its wordmark, in its proportions and size, its links, whether it offers Download, and whether it is a
// documentation site, wide with a search.
class HeaderSite {
  public readonly id: string;
  public readonly wordmarkRatio: number;
  public readonly wordmarkSize: SiteWordmarkSize;
  public readonly links: readonly SiteLink[];
  public readonly downloadHref: string | null;
  public readonly isDocs: boolean;

  public constructor(id: string, wordmarkRatio: number, wordmarkSize: SiteWordmarkSize, links: readonly SiteLink[], downloadHref: string | null, isDocs: boolean = false) {
    this.id = id;
    this.wordmarkRatio = wordmarkRatio;
    this.wordmarkSize = wordmarkSize;
    this.links = links;
    this.downloadHref = downloadHref;
    this.isDocs = isDocs;
  }
}

// A company's site, with six links and no Download, and a product's, with a large wordmark, three links and Download.
const company = new HeaderSite("a company's site with six links", 1311.818 / 197.396, SiteWordmarkSize.Small,
  ["Products", "Enterprise", "Documentation", "Customers", "About", "Contact"].map(t => new SiteLink(t, `#${t.toLowerCase().replaceAll(" ", "-")}`)), null);
const product = new HeaderSite("a product's site with three links and Download", 4, SiteWordmarkSize.Large,
  ["Product", "Docs", "Changelog"].map(t => new SiteLink(t, `#${t.toLowerCase()}`)), "#download");
// A documentation site, wide, with a search, three links and Download.
const docs = new HeaderSite("a documentation site with a search, three links and Download", 4, SiteWordmarkSize.Small,
  ["Guide", "API", "Changelog"].map(t => new SiteLink(t, `#${t.toLowerCase()}`)), "#download", true);

@Component({
  imports: [SiteHeaderComponent, SiteSearchDirective],
  template: `
    <nol-site-header [wordmark]="wordmark()" [wordmarkRatio]="ratio()" [wordmarkSize]="size()" [links]="links()" [social]="social" [downloadHref]="downloadHref()" [wide]="isDocs()">
      @if (isDocs()) {
        <input nolSiteSearch type="search" aria-label="Search" />
      }
    </nol-site-header>
  `
})
class SiteHeaderFitHostComponent {
  public readonly wordmark = signal(formatWordmark(800, 200));
  public readonly ratio = signal(4);
  public readonly size = signal(SiteWordmarkSize.Small);
  public readonly links = signal<readonly SiteLink[]>([]);
  public readonly social: readonly SiteSocialLink[] = social;
  public readonly downloadHref = signal<string | null>(null);
  public readonly isDocs = signal(false);
}

// What a header shows in its bar at one width: its box, whether it draws its menu, the box of each part it shows, in order,
// and how many of its links show.
class HeaderReading {
  public readonly width: number;
  public readonly box: DOMRect;
  public readonly isCollapsed: boolean;
  public readonly parts: readonly DOMRect[];
  public readonly linkCount: number;

  public constructor(width: number, box: DOMRect, isCollapsed: boolean, parts: readonly DOMRect[], linkCount: number) {
    this.width = width;
    this.box = box;
    this.isCollapsed = isCollapsed;
    this.parts = parts;
    this.linkCount = linkCount;
  }

  // Whether any part reaches past the header's edges.
  public get isOutside(): boolean {
    return this.parts.some(t => t.left < this.box.left - 0.5 || t.right > this.box.right + 0.5 || t.top < this.box.top - 0.5 || t.bottom > this.box.bottom + 0.5);
  }

  // Whether any part starts before the one before it ends.
  public get isOverlapping(): boolean {
    return this.parts.some((t, i) => i > 0 && t.left < DomFixture.at(this.parts, i - 1).right - 0.5);
  }
}

describe("SiteHeaderComponent's fit", () => {
  let fixture: ComponentFixture<SiteHeaderFitHostComponent>;
  let observers: RecordingResizeObserversFixture;

  const rem = (value: number): number => AppearanceFixture.toPixels(value);
  const header = (): HTMLElement => DomFixture.one(DomFixture.host(fixture), "nol-site-header");

  async function renderAsync(site: HeaderSite, mode: ThemeMode): Promise<void> {
    observers = new RecordingResizeObserversFixture();
    TestBed.configureTestingModule({ providers: [{ provide: ResizeTokens.observers, useValue: observers }] });
    AppearanceFixture.apply(DefaultTheme.theme, mode);
    fixture = TestBed.createComponent(SiteHeaderFitHostComponent);
    const host = fixture.componentInstance;
    host.wordmark.set(formatWordmark(site.wordmarkRatio * 200, 200));
    host.ratio.set(site.wordmarkRatio);
    host.size.set(site.wordmarkSize);
    host.links.set(site.links);
    host.downloadHref.set(site.downloadHref);
    host.isDocs.set(site.isDocs);
    fixture.detectChanges();
    await fixture.whenStable();
    await Promise.all(DomFixture.allOf(DomFixture.host(fixture), "img", HTMLImageElement).map(t => t.decode()));
  }

  // Draws the header the given number of pixels wide and lets it measure, as its observer would.
  function readAt(width: number): HeaderReading {
    header().style.setProperty("width", `${String(width)}px`);
    observers.notify([]);
    const bar = DomFixture.one(header(), ".nol-site-header-bar");
    const shown = [".nol-site-header-brand", ".nol-site-nav-link", "nol-site-theme-switch", ".nol-site-social", ".nol-site-download", ".nol-site-menu-button"]
      .flatMap(t => DomFixture.all(bar, t))
      .filter(t => t.checkVisibility());
    const parts = shown.map(t => t.getBoundingClientRect()).sort((a, b) => a.left - b.left);
    return new HeaderReading(width, header().getBoundingClientRect(), header().classList.contains("nol-site-header-collapsed"), parts, shown.filter(t => t.classList.contains("nol-site-nav-link")).length);
  }

  // Each part the phone bar lays out, with its box from the header's top left corner in rem and the tap area drawn after
  // it, or that it is hidden.
  function readPhoneBar(): readonly string[] {
    const origin = header().getBoundingClientRect();
    const round = (value: number): string => String(Math.round(value / rem(1) * 1000) / 1000);
    return [".nol-site-header-bar", ".nol-site-header-brand", "nol-site-lockup", ".nol-site-nav-link", "nol-site-theme-switch", ".nol-site-social", ".nol-site-download",
      ".nol-site-header-search", ".nol-site-search-button", ".nol-site-menu-button"].flatMap(t => DomFixture.all(header(), t).map(u => {
      if (u.getClientRects().length === 0)
        return `${t} hidden`;
      const box = u.getBoundingClientRect();
      const after = getComputedStyle(u, "::after");
      return `${t} ${[box.left - origin.left, box.top - origin.top, box.width, box.height].map(round).join(" ")} ${after.content} ${after.getPropertyValue("inset-block-start")} ${after.getPropertyValue("inset-inline-start")}`;
    }));
  }

  const windowWidth = window.innerWidth;
  const windowHeight = window.innerHeight;

  afterEach(async () => {
    AppearanceFixture.reset();
    await page.viewport(windowWidth, windowHeight);
  });

  for (const site of [company, product])
    for (const mode of AppearanceFixture.modes)
      it(`draws ${site.id} with no part over another or past the header, its links the links' gap from the lockup and the actions or in the menu, from 20rem to 160rem, ${mode}`, async () => {
        await renderAsync(site, mode);
        const readings: HeaderReading[] = [];
        for (let size = 20; size <= 160; size++)
          readings.push(readAt(rem(size)));
        const linkGap = (reading: HeaderReading): number => AppearanceFixture.measureLook(reading.width <= rem(62.5) ? "site-nav-gap-tablet" : "site-nav-gap");

        // Each part is inside the header and after the one before it, and the links show all together or not at all.
        expect(readings.filter(t => t.isOutside || t.isOverlapping).map(t => t.width)).toEqual([]);
        expect(readings.filter(t => ![0, site.links.length].includes(t.linkCount)).map(t => t.width)).toEqual([]);
        // Where the links show, the lockup ends and the actions start at least the links' own gap from them.
        const rows = readings.filter(t => t.linkCount > 0);
        expect(rows.filter(t => DomFixture.at(t.parts, 1).left - DomFixture.at(t.parts, 0).right < linkGap(t) - 0.5
          || DomFixture.at(t.parts, site.links.length + 1).left - DomFixture.at(t.parts, site.links.length).right < linkGap(t) - 0.5).map(t => t.width)).toEqual([]);
        // The header draws its menu up to one width and its row from there up, never the menu again.
        const firstRow = readings.findIndex(t => t.linkCount > 0);
        expect(firstRow).toBeGreaterThan(0);
        expect(readings.slice(firstRow).every(t => t.linkCount > 0 && !t.isCollapsed)).toBe(true);
      });

  for (const mode of AppearanceFixture.modes)
    it(`draws six links, before it has measured, as on a prerendered page, only between the lockup and the actions, a link that doesn't fit out of sight below the row, from 47.5rem to 70rem, ${mode}`, async () => {
      await renderAsync(company, mode);
      header().classList.remove("nol-site-header-measured", "nol-site-header-collapsed");
      const bar = DomFixture.one(header(), ".nol-site-header-bar");
      const failures: number[] = [];
      const hidden: number[] = [];
      for (let width = rem(47.5) + 1; width <= rem(70); width += rem(0.5)) {
        header().style.setProperty("width", `${String(width)}px`);
        const brand = DomFixture.one(bar, ".nol-site-header-brand").getBoundingClientRect();
        const nav = DomFixture.one(bar, ".nol-site-header-nav").getBoundingClientRect();
        const actions = DomFixture.all(bar, "nol-site-theme-switch, .nol-site-social").filter(t => t.checkVisibility()).map(t => t.getBoundingClientRect().left);
        const links = DomFixture.all(bar, ".nol-site-nav-link").map(t => t.getBoundingClientRect());
        const shown = links.filter(t => t.top < nav.bottom - 0.5);
        const isInside = shown.every(t => t.left >= nav.left - 0.5 && t.right <= nav.right + 0.5 && t.bottom <= nav.bottom + 0.5);
        const isApart = shown.every((t, i) => i === 0 || t.left >= DomFixture.at(shown, i - 1).right - 0.5);
        if (nav.left < brand.right - 0.5 || nav.right > Math.min(...actions) + 0.5 || !isInside || !isApart)
          failures.push(width);
        if (shown.length < links.length)
          hidden.push(width);
      }

      expect(failures).toEqual([]);
      expect(hidden).toContain(rem(47.5) + 1);
      expect(header().classList.contains("nol-site-header-measured")).toBe(false);
    });

  for (const width of [20, 40, 47.5])
    it(`draws a phone's bar at ${String(width)}rem before it has measured, as on a prerendered page, its menu button showing and no link`, async () => {
      await renderAsync(company, ThemeMode.Light);
      header().classList.remove("nol-site-header-measured", "nol-site-header-collapsed");
      header().style.setProperty("width", `${String(rem(width))}px`);
      const bar = DomFixture.one(header(), ".nol-site-header-bar");
      const shown = (selector: string): number => DomFixture.all(bar, selector).filter(t => t.getClientRects().length > 0).length;

      expect([shown(".nol-site-menu-button"), shown(".nol-site-nav-link"), shown(".nol-site-social"), shown("nol-site-theme-switch")]).toEqual([1, 0, 0, 0]);
    });

  for (const site of [company, product, docs])
    for (const width of [20, 40, 47.5])
      for (const mode of AppearanceFixture.modes)
        it(`draws the same phone bar at ${String(width)}rem before it has measured as once it has, with the theme switch, and a wide site's Download, in the menu, for ${site.id}, ${mode}`, async () => {
          await renderAsync(site, mode);
          const reading = readAt(rem(width));
          header().classList.add("nol-site-header-compact");
          const measured = readPhoneBar();
          header().classList.remove("nol-site-header-measured", "nol-site-header-collapsed", "nol-site-header-compact");

          expect([reading.isCollapsed, readPhoneBar()]).toEqual([true, measured]);
          expect(measured.filter(t => !t.endsWith(" hidden")).map(t => t.split(" ")[0])).toEqual([".nol-site-header-bar", ".nol-site-header-brand", "nol-site-lockup",
            ...Object.isNull(site.downloadHref) || site.isDocs || width <= 30 ? [] : [".nol-site-download"], ...site.isDocs ? [".nol-site-search-button"] : [], ".nol-site-menu-button"]);
        });

  it("draws the menu for six links at 768 pixels, where their row would run under the lockup and the theme switch, and the row once it fits", async () => {
    await renderAsync(company, ThemeMode.Light);

    expect([readAt(768)].map(t => [t.isCollapsed, t.linkCount])).toEqual([[true, 0]]);
    expect([readAt(rem(160))].map(t => [t.isCollapsed, t.linkCount])).toEqual([[false, 6]]);
  });

  it("draws the menu where its large wordmark would be cut short, though its one link fits beside it", async () => {
    await renderAsync(new HeaderSite("a site with a very wide wordmark and one link", 40, SiteWordmarkSize.Large, [new SiteLink("Docs", "#docs")], null), ThemeMode.Light);
    const reading = readAt(rem(56));
    const brand = DomFixture.one(header(), ".nol-site-header-brand");

    expect([reading.isCollapsed, reading.linkCount, reading.isOutside, reading.isOverlapping, brand.scrollWidth <= brand.clientWidth]).toEqual([true, 0, false, false, true]);
  });

  it("keeps three links and Download in the row from just over 47.5rem, as a product's site draws them today", async () => {
    await renderAsync(product, ThemeMode.Light);

    expect([readAt(rem(47.5) + 1), readAt(rem(64))].map(t => [t.isCollapsed, t.linkCount])).toEqual([[false, 3], [false, 3]]);
  });

  it("draws the menu at 768 pixels in a browser without checkVisibility, as Safari before 17.4, with no error", async () => {
    const check = vi.spyOn(Element.prototype, "checkVisibility").mockImplementation(() => {
      throw new TypeError("checkVisibility is not a function");
    });
    try {
      await renderAsync(company, ThemeMode.Light);
      header().style.setProperty("width", "768px");
      observers.notify([]);

      expect([header().classList.contains("nol-site-header-collapsed"), check.mock.calls.length]).toEqual([true, 0]);
    } finally {
      check.mockRestore();
    }
  });

  it("draws its menu with no container style query, which Safari before 18 and Firefox before 151 don't have", async () => {
    await renderAsync(company, ThemeMode.Light);
    const conditions = (rules: CSSRuleList): string[] => [...rules].flatMap(t => t instanceof CSSContainerRule
      ? [t.conditionText, ...conditions(t.cssRules)]
      : t instanceof CSSGroupingRule ? conditions(t.cssRules) : []);
    const queries = [...document.styleSheets].flatMap(t => conditions(t.cssRules)).filter(t => t.includes("nol-site-header"));

    expect(queries.length).toBeGreaterThan(0);
    expect(queries.filter(t => t.includes("style("))).toEqual([]);
  });

  it("measures its row as soon as it renders, before the page paints, with no reading of its observer", async () => {
    await page.viewport(768, 800);
    await renderAsync(company, ThemeMode.Light);

    expect(header().classList.contains("nol-site-header-collapsed")).toBe(true);
  });
});
