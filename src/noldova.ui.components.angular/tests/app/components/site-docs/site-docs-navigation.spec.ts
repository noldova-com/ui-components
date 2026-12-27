/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Location } from "@angular/common";
import { ApplicationRef } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";
import { userEvent } from "vitest/browser";

import { DomFixture } from "../../../fixtures/dom.fixture";
import { SiteDocsSampleFixture } from "../../../fixtures/site-docs-sample.fixture";
import { SiteDocsFixture } from "../../../fixtures/site-docs.fixture";

describe("SiteDocsComponent's navigation", () => {
  const PLACE: number = 700;
  const menuLinks = ".nol-site-docs-menu-link";
  const outlineLinks = ".nol-site-docs-outline-link";

  const field = (host: HTMLElement): HTMLInputElement => DomFixture.oneOf(host, "input[type=search]", HTMLInputElement);

  const bandBottom = (host: HTMLElement): number => DomFixture.one(host, ".nol-site-docs-main-search").getBoundingClientRect().bottom;

  const searchState = (host: HTMLElement): readonly unknown[] =>
    [DomFixture.all(host, ".nol-site-docs-search-results").length, field(host).getAttribute("aria-expanded"), field(host).getAttribute("aria-activedescendant")];

  const closed = [0, "false", null];

  const titleOf = (host: HTMLElement): string => DomFixture.one(host, "main h1").textContent.trim();

  const scrollDown = (): void => {
    window.scrollTo(0, PLACE);
    expect(window.scrollY).toBe(PLACE);
  };

  const searchAsync = async (host: HTMLElement, text: string): Promise<void> => {
    await userEvent.fill(field(host), text);
    await SiteDocsFixture.untilAsync(() => expect(DomFixture.all(host, ".nol-site-docs-search-result").length).toBeGreaterThan(0));
    await userEvent.keyboard("{ArrowDown}");
    await SiteDocsFixture.untilAsync(() => expect(field(host).getAttribute("aria-activedescendant")).toBe("nol-site-docs-search-option-0"));
  };

  const modified = (link: HTMLElement, init: MouseEventInit): boolean => {
    let isBrowsers = false;
    window.addEventListener("click", event => {
      isBrowsers = !event.defaultPrevented;
      event.preventDefault();
    }, { once: true });
    link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));
    return isBrowsers;
  };

  afterEach(() => SiteDocsFixture.resetAsync());

  describe.each([
    ["Enter", (): Promise<void> => userEvent.keyboard("{Enter}")],
    ["a click", (): Promise<void> => userEvent.click(DomFixture.one(document, ".nol-site-docs-search-result"))]
  ])("on a search result, by %s", (_case, chooseAsync) => {
    it.each([
      ["another page", SiteDocsSampleFixture.LINK, SiteDocsSampleFixture.LONG, SiteDocsSampleFixture.LONG_LINK],
      ["the page shown", SiteDocsSampleFixture.LONG_LINK, SiteDocsSampleFixture.LONG, SiteDocsSampleFixture.LONG_LINK]
    ])("opens %s at its top, wherever this one was scrolled to", async (_page, from, title, link) => {
      const host = DomFixture.host(await SiteDocsFixture.renderAsync(from));
      await searchAsync(host, title);
      scrollDown();

      await chooseAsync();

      await SiteDocsFixture.untilAsync(() => expect([titleOf(host), window.scrollY]).toEqual([title, 0]));
      expect(TestBed.inject(Router).url).toBe(link);
      expect([field(host).value, ...searchState(host)]).toEqual(["", ...closed]);
    });

    it.each([
      ["heron", "Docs main", "docs-main-1"],
      ["curlew", "Usage", "usage"],
      ["plover", "Usage", "usage-1"],
      ["whimbrel", "Usage", "usage-2"],
      ["dotterel", "Usage", "usage-2"],
      ["bittern", "Usage", "usage-3"],
      ["godwit", "Usage", "usage-4"],
      ["dunlin", "__init__", "__init__"]
    ])("leads from %s to the section that holds it, and again once the reader has scrolled away", async (word, title, fragment) => {
      const host = DomFixture.host(await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LINK));
      const reachedAsync = (): Promise<void> => SiteDocsFixture.untilAsync(() => {
        const text = DomFixture.all(host, ".nol-site-docs-page-body p").find(t => t.textContent.includes(word));
        const heading = DomFixture.all(host, ".nol-markdown-heading").findLast(t => text && t.compareDocumentPosition(text) & Node.DOCUMENT_POSITION_FOLLOWING);
        expect(heading?.textContent?.trim()).toBe(title);
        expect(Math.abs(Number(heading?.getBoundingClientRect().top) - bandBottom(host))).toBeLessThanOrEqual(1);
      });
      await searchAsync(host, word);

      await chooseAsync();
      await reachedAsync();
      expect(TestBed.inject(Router).url).toBe(`${SiteDocsSampleFixture.LONG_LINK}#${fragment}`);

      window.scrollTo(0, 0);
      await searchAsync(host, word);
      await chooseAsync();
      await reachedAsync();
    });
  });

  it.each([
    ["the menu", SiteDocsSampleFixture.LINK, menuLinks, SiteDocsSampleFixture.LONG],
    ["the menu, for the page shown", SiteDocsSampleFixture.LONG_LINK, menuLinks, SiteDocsSampleFixture.LONG],
    ["the footer", SiteDocsSampleFixture.LINK, "nol-site-footer a", "Changelog"]
  ])("opens a page from %s at its top, wherever this one was scrolled to", async (_case, from, selector, title) => {
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(from));
    scrollDown();

    SiteDocsFixture.byText(host, selector, title).click();

    await SiteDocsFixture.untilAsync(() => expect([titleOf(host), window.scrollY]).toEqual([title, 0]));
  });

  it("leaves the place to the browser on the way back", async () => {
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LINK));
    TestBed.inject(Router).setUpLocationChangeListener();
    SiteDocsFixture.byText(host, menuLinks, SiteDocsSampleFixture.LONG).click();
    await SiteDocsFixture.routedAsync(SiteDocsSampleFixture.LONG_LINK);
    await SiteDocsFixture.untilAsync(() => expect([titleOf(host), window.scrollY]).toEqual([SiteDocsSampleFixture.LONG, 0]));
    const scrolled = vi.spyOn(window, "scrollTo");

    try {
      TestBed.inject(Location).back();
      await SiteDocsFixture.untilAsync(() => expect(titleOf(host)).toBe(SiteDocsSampleFixture.TITLE));
      await SiteDocsFixture.routedAsync(SiteDocsSampleFixture.LINK);
      await TestBed.inject(ApplicationRef).whenStable();
      expect(scrolled).not.toHaveBeenCalled();
    } finally {
      scrolled.mockRestore();
    }
  });

  it.each([["back", "docs-main-1"], ["forward", "__init__"]] as const)("leaves the place to the browser on the way %s to a section, also as the page grows, and reaches the section once it is chosen again", async (way, fragment) => {
    await SiteDocsFixture.viewAsync(1440, 900);
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LONG_LINK));
    TestBed.inject(Router).setUpLocationChangeListener();
    const chooseAsync = async (title: string, name: string): Promise<void> => {
      const link = await SiteDocsFixture.untilAsync(() => SiteDocsFixture.byText(host, outlineLinks, title));
      link.click();
      await SiteDocsFixture.routedAsync(`${SiteDocsSampleFixture.LONG_LINK}#${name}`);
    };
    const goAsync = async (to: "back" | "forward", name: string): Promise<void> => {
      TestBed.inject(Location)[to]();
      await SiteDocsFixture.routedAsync(`${SiteDocsSampleFixture.LONG_LINK}#${name}`);
      await TestBed.inject(ApplicationRef).whenStable();
    };
    await chooseAsync("Docs main", "docs-main-1");
    await chooseAsync("__init__", "__init__");
    if (way === "forward")
      await goAsync("back", "docs-main-1");
    scrollDown();
    const reached = vi.spyOn(Element.prototype, "scrollIntoView");

    try {
      await goAsync(way, fragment);
      expect(window.scrollY).toBe(PLACE);
      DomFixture.one(host, "main h1").style.paddingBlockStart = "20rem";
      document.fonts.dispatchEvent(new Event("loadingdone"));
      expect(reached).not.toHaveBeenCalled();
    } finally {
      reached.mockRestore();
    }
    const title = fragment === "__init__" ? fragment : "Docs main";
    await chooseAsync(title, fragment);
    await SiteDocsFixture.untilAsync(() => expect(Math.abs(SiteDocsFixture.byText(host, ".nol-markdown-heading", title).getBoundingClientRect().top - bandBottom(host))).toBeLessThanOrEqual(1));
  });

  it.each([
    ["Tab", (): Promise<void> => userEvent.tab()],
    ["a click beside it", (): Promise<void> => userEvent.click(DomFixture.one(document, "nol-site-docs-outline"), { position: { x: 2, y: 2 } })],
    ["a page of the menu", (host: HTMLElement): Promise<void> => userEvent.click(SiteDocsFixture.byText(host, menuLinks, SiteDocsSampleFixture.LONG))],
    ["a section of the list", (host: HTMLElement): Promise<void> => userEvent.click(SiteDocsFixture.byText(host, outlineLinks, "Next steps"))],
    ["a page opened another way", async (): Promise<void> => void await TestBed.inject(Router).navigateByUrl(SiteDocsSampleFixture.LONG_LINK)]
  ])("closes the results on %s, keeping what was typed", async (_case, leaveAsync) => {
    await SiteDocsFixture.viewAsync(1440, 900);
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LINK));
    await SiteDocsFixture.untilAsync(() => expect(DomFixture.all(host, outlineLinks).length).toBeGreaterThan(0));
    await searchAsync(host, "teammate");

    await leaveAsync(host);

    await SiteDocsFixture.untilAsync(() => expect(searchState(host)).toEqual(closed));
    expect(field(host).value).toBe("teammate");
  });

  it("closes the results once a phone's reader has scrolled their field under the header, and brings the field back with them on the down arrow", async () => {
    await SiteDocsFixture.viewAsync(SiteDocsFixture.PHONE_WIDTH, SiteDocsFixture.PHONE_HEIGHT);
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LINK));
    await searchAsync(host, "teammate");
    const bar = DomFixture.one(host, "nol-site-docs-pages-bar");

    window.scrollTo(0, 10);
    await SiteDocsFixture.untilAsync(() => expect(field(host).getBoundingClientRect().bottom).toBeGreaterThan(bar.getBoundingClientRect().bottom));
    expect(searchState(host)[0]).toBe(1);
    scrollDown();
    await SiteDocsFixture.untilAsync(() => expect(searchState(host)).toEqual(closed));

    await userEvent.keyboard("{ArrowDown}");
    await SiteDocsFixture.untilAsync(() => expect(searchState(host)).toEqual([1, "true", "nol-site-docs-search-option-0"]));
    expect(field(host).getBoundingClientRect().top).toBeGreaterThanOrEqual(bar.getBoundingClientRect().bottom - 1);
  });

  it.each([{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }])("leaves a click with %o on a section, a result or a page to the browser, and this page as it is", async init => {
    await SiteDocsFixture.viewAsync(1440, 900);
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LINK));
    await SiteDocsFixture.untilAsync(() => expect(DomFixture.all(host, outlineLinks).length).toBeGreaterThan(0));
    await searchAsync(host, "teammate");
    scrollDown();
    const state = (): readonly unknown[] => [window.scrollY, TestBed.inject(Router).url, document.activeElement, field(host).value, ...searchState(host)];
    const before = state();

    expect([SiteDocsFixture.byText(host, outlineLinks, "Next steps"), DomFixture.one(host, ".nol-site-docs-search-result"), SiteDocsFixture.byText(host, menuLinks, "Install")]
      .map(t => modified(t, init))).toEqual([true, true, true]);

    expect(state()).toEqual(before);
  });

  it("keeps a phone's menu open, and the focus where it is, on a page opened elsewhere", async () => {
    await SiteDocsFixture.viewAsync(SiteDocsFixture.PHONE_WIDTH, SiteDocsFixture.PHONE_HEIGHT);
    const host = DomFixture.host(await SiteDocsFixture.renderAsync("/"));
    const button = DomFixture.one(host, "button.nol-site-docs-menu-button");
    await userEvent.click(button);
    await SiteDocsFixture.untilAsync(() => expect(button.getAttribute("aria-expanded")).toBe("true"));

    expect(modified(SiteDocsFixture.byText(host, menuLinks, "Install"), { ctrlKey: true })).toBe(true);

    expect([button.getAttribute("aria-expanded"), document.activeElement, TestBed.inject(Router).url]).toEqual(["true", button, "/"]);
  });
});
