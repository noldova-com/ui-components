/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { userEvent } from "vitest/browser";

import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { SiteDocsSampleFixture } from "../../../fixtures/site-docs-sample.fixture";
import { SiteDocsFixture } from "../../../fixtures/site-docs.fixture";

describe("SiteDocsComponent's layout", () => {
  const tokenRem = (name: string): number => AppearanceFixture.measureLook(name) / SiteDocsFixture.rem();

  const headerBottom = (host: HTMLElement): number =>
    Math.max(...["nol-site-header", "nol-site-docs-pages-bar"].map(t => DomFixture.one(host, t).getBoundingClientRect()).filter(t => t.height > 0).map(t => t.bottom));

  const sampleAsync = async (width: number, height: number, url: string = SiteDocsSampleFixture.LINK): Promise<HTMLElement> => {
    await SiteDocsFixture.viewAsync(width, height);
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(url));
    await SiteDocsFixture.untilAsync(() => expect(DomFixture.all(host, ".nol-site-docs-outline-link")).toHaveLength(SiteDocsSampleFixture.SECTIONS.length));
    return host;
  };

  const boxOf = (host: HTMLElement, selector: string): DOMRect => DomFixture.one(host, selector).getBoundingClientRect();

  const scrollAsync = async (top: number): Promise<void> => {
    window.scrollTo({ top, behavior: "instant" });
    await SiteDocsFixture.untilAsync(() => expect(window.scrollY).toBeGreaterThan(0));
  };

  afterEach(async () => {
    await ForcedColorsFixture.resetAsync();
    await SiteDocsFixture.resetAsync();
  });

  it.each([[375, 1], [767, 1], [768, 2], [1199, 2], [1200, 3], [1920, 3]])("at %ipx wide draws %i columns inside the window, across at most the site's content width and its inset", async (width, columns) => {
    const host = await sampleAsync(width, 800);
    const rem = SiteDocsFixture.rem();
    const body = boxOf(host, ".nol-site-docs-body");

    expect(getComputedStyle(DomFixture.one(host, ".nol-site-docs-body")).gridTemplateColumns.split(" ")).toHaveLength(columns);
    expect(SiteDocsFixture.overflowWidth()).toBe(0);
    expect(body.width / rem).toBeLessThanOrEqual(tokenRem("site-content-width") + 2 * tokenRem("site-padding-inline") + 0.01);
    expect(Math.abs(body.left - (document.documentElement.clientWidth - body.right)) / rem).toBeLessThanOrEqual(0.01);
  });

  it("draws the docs' text at 14px, its menu's lines 20px tall and its paragraphs' one and a half times as tall", async () => {
    const host = await sampleAsync(SiteDocsFixture.DESKTOP_WIDTH, SiteDocsFixture.DESKTOP_HEIGHT);
    const rem = SiteDocsFixture.rem();
    const styles = [".nol-site-docs-menu-link", "main p.nol-markdown-paragraph"].map(t => getComputedStyle(DomFixture.one(host, t)));

    expect(styles.map(t => [Number.parseFloat(t.fontSize) / rem, Number.parseFloat(t.lineHeight) / rem])).toEqual([[0.875, 1.25], [0.875, expect.closeTo(1.3125, 3)]]);
  });

  it("starts the header's lockup over the menu's text and ends its Download over the list's links, with the search, the menu and the list on one line that holds as the page scrolls", async () => {
    const host = await sampleAsync(SiteDocsFixture.DESKTOP_WIDTH, SiteDocsFixture.DESKTOP_HEIGHT);
    const rem = SiteDocsFixture.rem();
    const range = document.createRange();
    range.selectNodeContents(DomFixture.one(host, ".nol-site-docs-menu-link"));
    const header = headerBottom(host);
    const tops = (): readonly boolean[] => ["nol-site-docs-search input", ".nol-site-docs-menu-link", ".nol-site-docs-outline-title"].map(t => Math.abs(boxOf(host, t).top - header - 1.5 * rem) <= 0.5);

    expect(Math.abs(boxOf(host, "nol-site-header .nol-site-lockup-link").left - range.getBoundingClientRect().left) / rem).toBeLessThanOrEqual(0.01);
    expect(Math.abs(boxOf(host, "nol-site-header .nol-site-download").right - boxOf(host, ".nol-site-docs-outline-list").right) / rem).toBeLessThanOrEqual(0.01);
    expect(tops()).toEqual([true, true, true]);
    await scrollAsync(document.documentElement.scrollHeight / 2);
    expect(tops()).toEqual([true, true, true]);
  });

  it.each([
    [SiteDocsFixture.DESKTOP_WIDTH, SiteDocsFixture.DESKTOP_HEIGHT, 1.5],
    [SiteDocsFixture.PHONE_WIDTH, SiteDocsFixture.PHONE_HEIGHT, 0]
  ])("at %i by %i keeps the menu under the header, in front of the page and in the window while the page scrolls, scrolling on its own in a window too short for it", async (width, height, step) => {
    const host = await sampleAsync(width, height);
    const menu = DomFixture.one(host, "#nol-site-docs-menu");
    if (width === SiteDocsFixture.PHONE_WIDTH)
      await userEvent.click(DomFixture.one(host, "button.nol-site-docs-menu-button"));
    const expectInView = (): void => {
      const box = menu.getBoundingClientRect();

      expect(Math.abs(box.top - headerBottom(host) - step * SiteDocsFixture.rem())).toBeLessThanOrEqual(0.5);
      expect(box.bottom).toBeLessThanOrEqual(window.innerHeight + 0.5);
      expect(menu.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))).toBe(true);
    };

    await SiteDocsFixture.untilAsync(expectInView);
    await scrollAsync(document.documentElement.scrollHeight / 2);
    await SiteDocsFixture.untilAsync(expectInView);
    await SiteDocsFixture.viewAsync(width, SiteDocsFixture.SHORT_HEIGHT);
    await SiteDocsFixture.untilAsync(() => expect(menu.scrollHeight).toBeGreaterThan(menu.clientHeight));
    await SiteDocsFixture.untilAsync(expectInView);
    menu.scrollTop = menu.scrollHeight;
    expect(menu.scrollTop).toBeGreaterThan(0);
  });

  it.each([
    [SiteDocsFixture.DESKTOP_WIDTH, SiteDocsFixture.DESKTOP_HEIGHT],
    [SiteDocsFixture.PHONE_WIDTH, SiteDocsFixture.PHONE_HEIGHT]
  ])("at %i by %i puts the search first in the page's column, across the page's text, above its title", async (width, height) => {
    const host = await sampleAsync(width, height);
    const main = DomFixture.one(host, "main");
    const field = boxOf(host, "main nol-site-docs-search input");
    const page = boxOf(host, ".nol-site-docs-page");

    expect([main.id, main.firstElementChild?.querySelectorAll("nol-site-docs-search").length]).toEqual(["docs-main", 1]);
    expect([Math.abs(field.left - page.left), Math.abs(field.right - page.right)].every(t => t <= 0.5)).toBe(true);
    expect([field.top >= headerBottom(host), field.bottom <= boxOf(host, ".nol-site-docs-page-title").top]).toEqual([true, true]);
    expect(field.height / SiteDocsFixture.rem()).toBeCloseTo(3, 3);
  });

  it.each([
    [SiteDocsFixture.DESKTOP_WIDTH, SiteDocsFixture.DESKTOP_HEIGHT],
    [SiteDocsFixture.PHONE_WIDTH, SiteDocsFixture.PHONE_HEIGHT]
  ])("at %i by %i stands the footer under the page's text and in line with it", async (width, height) => {
    const host = await sampleAsync(width, height);
    const main = DomFixture.one(host, "main");
    const inset = Number.parseFloat(getComputedStyle(main).paddingInlineStart);
    const footer = boxOf(host, "nol-site-footer");

    expect(footer.top - main.getBoundingClientRect().bottom).toBeCloseTo(0, 1);
    expect([footer.left, footer.right]).toEqual([main.getBoundingClientRect().left, main.getBoundingClientRect().right]);
    expect(boxOf(host, "nol-site-footer .nol-site-lockup-link").left - footer.left).toBeCloseTo(inset, 1);
  });

  it("keeps the menu and the list under the header at the page's end, beside the footer", async () => {
    const host = await sampleAsync(SiteDocsFixture.DESKTOP_WIDTH, SiteDocsFixture.DESKTOP_HEIGHT);
    await scrollAsync(document.documentElement.scrollHeight);
    const menu = boxOf(host, ".nol-site-docs-menu");
    const list = boxOf(host, "nol-site-docs-outline");
    const footer = boxOf(host, "nol-site-footer");

    expect([menu.top - headerBottom(host), list.top - headerBottom(host)]).toEqual([1.5 * SiteDocsFixture.rem(), 0]);
    expect([menu.bottom <= window.innerHeight, list.bottom <= window.innerHeight, menu.right <= footer.left + 0.5, footer.right <= list.left + 0.5]).toEqual([true, true, true, true]);
  });

  it.each([
    [SiteDocsFixture.DESKTOP_WIDTH, SiteDocsFixture.DESKTOP_HEIGHT],
    [SiteDocsFixture.PHONE_WIDTH, SiteDocsFixture.PHONE_HEIGHT]
  ])("at %i by %i lands a heading an address names right under what stays at the top", async (width, height) => {
    const host = await sampleAsync(width, height, `${SiteDocsSampleFixture.LINK}#your-first-chat`);
    const edge = (): number => width === SiteDocsFixture.PHONE_WIDTH ? headerBottom(host) : boxOf(host, ".nol-site-docs-main-search").bottom;

    await SiteDocsFixture.untilAsync(() => {
      expect(window.scrollY).toBeGreaterThan(0);
      expect(Math.abs(boxOf(host, "#your-first-chat").top - edge())).toBeLessThanOrEqual(1);
    });
  });

  it("stands the pages bar under the header on a phone, also under the header's open menu on a scrolled page, its glyph at the site's inset", async () => {
    const host = await sampleAsync(SiteDocsFixture.PHONE_WIDTH, SiteDocsFixture.PHONE_HEIGHT);
    const rem = SiteDocsFixture.rem();
    const bar = DomFixture.one(host, "nol-site-docs-pages-bar");
    const gap = (): number => Math.abs(bar.getBoundingClientRect().top - boxOf(host, "nol-site-header").bottom);

    expect([gap(), bar.getBoundingClientRect().height / rem]).toEqual([0, tokenRem("site-header-height-phone")]);
    expect(boxOf(host, ".nol-site-docs-menu-button [nolButtonIcon]").left / rem).toBeCloseTo(tokenRem("site-padding-inline-phone"), 2);
    await scrollAsync(document.documentElement.scrollHeight / 2);
    await userEvent.click(DomFixture.one(host, "nol-site-header .nol-site-menu-button"));
    await SiteDocsFixture.untilAsync(() => {
      const box = bar.getBoundingClientRect();
      expect(box.top).toBeGreaterThan(3 * rem);
      expect(gap()).toBeLessThanOrEqual(0.5);
      expect(bar.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))).toBe(true);
    });
  });

  it("marks the menu's current page with the highlight fill and its text under forced colors, through hover and focus", async () => {
    await ForcedColorsFixture.activateAsync();
    const nav = DomFixture.one(DomFixture.host(await SiteDocsFixture.renderAsync("/install")), "#nol-site-docs-menu");
    const current = SiteDocsFixture.byText(nav, "a", "Install");
    const colors = (): readonly string[] => [getComputedStyle(current).backgroundColor, getComputedStyle(current).color];
    const marked = ["Highlight", "HighlightText"].map(t => ForcedColorsFixture.resolve(t));

    expect(colors()).toEqual(marked);
    await userEvent.keyboard("{Shift}");
    current.focus();
    await SiteDocsFixture.untilAsync(() => expect(getComputedStyle(current).outlineColor).toBe(ForcedColorsFixture.resolve("HighlightText")));
    await userEvent.hover(current);
    await SiteDocsFixture.untilAsync(() => expect(current.matches(":hover")).toBe(true));
    expect(colors()).toEqual(marked);
  });
});
