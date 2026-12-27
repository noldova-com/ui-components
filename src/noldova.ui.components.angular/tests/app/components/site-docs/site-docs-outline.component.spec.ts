/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";
import { userEvent } from "vitest/browser";

import "@noldova/context.core";

import { SiteDocsPage } from "../../../../src/app/models/site-docs-page";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { EmulatedMediaFixture } from "../../../fixtures/emulated-media.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { SiteDocsSampleFixture } from "../../../fixtures/site-docs-sample.fixture";
import { SiteDocsFixture } from "../../../fixtures/site-docs.fixture";

describe("SiteDocsOutlineComponent", () => {
  const headings = ".nol-site-docs-page-body .nol-markdown-heading[role=heading]";

  const links = (host: HTMLElement): readonly HTMLElement[] => DomFixture.all(host, "nav[aria-labelledby=\"nol-site-docs-outline-title\"] a");

  const titles = (host: HTMLElement): readonly string[] => links(host).map(t => t.textContent.trim());

  const addressOf = (link: HTMLElement): URL => new URL(link.getAttribute("href") ?? String(), document.baseURI);

  const targetOf = (link: HTMLElement): HTMLElement => DomFixture.one(document, addressOf(link).hash);

  const settledAsync = async (host: HTMLElement): Promise<void> => {
    await SiteDocsFixture.untilAsync(() => expect(titles(host)).toEqual(SiteDocsSampleFixture.titles()));
  };

  const depthOf = (link: HTMLElement): number => link.classList.contains("nol-site-docs-outline-nested") ? 1 : 0;

  const textStart = (link: HTMLElement): number => {
    const range = document.createRange();
    range.selectNodeContents(link);
    return range.getBoundingClientRect().left;
  };

  const bandBottom = (host: HTMLElement): number => DomFixture.one(host, ".nol-site-docs-main-search").getBoundingClientRect().bottom;

  const current = (host: HTMLElement): readonly string[] => links(host).filter(t => t.getAttribute("aria-current") === "location").map(t => t.textContent.trim());

  afterEach(async () => {
    await EmulatedMediaFixture.resetAsync();
    await ForcedColorsFixture.resetAsync();
    await SiteDocsFixture.resetAsync();
  });

  it("lists a page's second- and third-level Markdown headings in order under its label, each linking to its heading on the page", async () => {
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LINK));
    await settledAsync(host);
    const nav = DomFixture.one(host, "nav[aria-labelledby=\"nol-site-docs-outline-title\"]");

    expect(DomFixture.one(nav, "#nol-site-docs-outline-title").textContent.trim()).toBe("On this page");
    expect(links(host).map(t => targetOf(t).textContent.trim())).toEqual(SiteDocsSampleFixture.titles());
    expect(links(host).map(t => targetOf(t).getAttribute("aria-level"))).toEqual(SiteDocsSampleFixture.depths().map(t => String(t + 2)));
    expect(links(host).map(depthOf)).toEqual(SiteDocsSampleFixture.depths());
    expect(links(host).every(t => addressOf(t).pathname.startsWith(SiteDocsSampleFixture.LINK))).toBe(true);
  });

  it("starts every section's text at one edge and every nested entry's at one edge further in, all inside the list", async () => {
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LINK));
    await settledAsync(host);
    const rem = SiteDocsFixture.rem();
    const list = DomFixture.one(host, ".nol-site-docs-outline-list").getBoundingClientRect();
    const sections = links(host).filter(t => depthOf(t) === 0).map(textStart);
    const nested = links(host).filter(t => depthOf(t) === 1).map(textStart);
    const [section = Number.NaN] = sections;
    const [inner = Number.NaN] = nested;

    expect(sections.map(t => Math.abs(t - section) / rem)).toEqual(sections.map(() => expect.closeTo(0, 2)));
    expect(nested.map(t => Math.abs(t - inner) / rem)).toEqual(nested.map(() => expect.closeTo(0, 2)));
    expect((inner - section) / rem).toBeGreaterThan(0.25);
    for (const link of links(host)) {
      expect(link.getBoundingClientRect().left).toBeGreaterThanOrEqual(list.left);
      expect(link.getBoundingClientRect().right).toBeLessThanOrEqual(list.right + 0.5);
    }
  });

  it("lists exactly the second- and third-level headings of every page the menu links, and shows no list for a page with none", async () => {
    const host = DomFixture.host(await SiteDocsFixture.renderAsync("/"));

    for (const page of SiteDocsSampleFixture.PAGES) {
      await TestBed.inject(Router).navigateByUrl(page.link);
      await SiteDocsFixture.untilAsync(() => {
        const main = DomFixture.one(host, "main");
        expect(DomFixture.one(main, "h1").textContent.trim()).toBe(page.title);
        expect(DomFixture.all(main, ".nol-site-docs-page-body .nol-markdown-blocks > *").length).toBeGreaterThan(0);
        const own = DomFixture.all(main, `${headings}[aria-level="2"], ${headings}[aria-level="3"]`);
        expect(titles(host)).toEqual(own.map(t => t.textContent.trim()));
        expect(Object.isNull(host.querySelector("nav[aria-labelledby=\"nol-site-docs-outline-title\"]"))).toBe(own.length === 0);
      });
    }
  });

  it("leaves out the page's title and any heading deeper than the third level", async () => {
    const text = `${SiteDocsSampleFixture.TEXT}\n\n#### Fine print\n\n${SiteDocsSampleFixture.PARAGRAPH}`;
    const page = new SiteDocsPage(SiteDocsSampleFixture.TITLE, "deep", text);
    const host = DomFixture.host(await SiteDocsFixture.renderAsync("/deep", [SiteDocsSampleFixture.route(page)]));
    await SiteDocsFixture.untilAsync(() => expect(DomFixture.all(host, headings).map(t => t.textContent.trim())).toContain("Fine print"));

    await settledAsync(host);
    expect(titles(host)).not.toContain(SiteDocsSampleFixture.TITLE);
  });

  it("scrolls the section a link names to just below the header's search band, puts its anchor in the address and marks it, and does so again for the same link", async () => {
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LINK));
    await settledAsync(host);
    const link = SiteDocsFixture.byText(host, ".nol-site-docs-outline-link", "Your first chat");
    const target = targetOf(link);

    await userEvent.click(link);
    await SiteDocsFixture.untilAsync(() => {
      expect(Math.abs(target.getBoundingClientRect().top - bandBottom(host))).toBeLessThanOrEqual(1);
      expect(current(host)).toEqual(["Your first chat"]);
    });
    expect(TestBed.inject(Router).url).toBe(`${SiteDocsSampleFixture.LINK}#${target.id}`);

    window.scrollTo(0, 0);
    await SiteDocsFixture.untilAsync(() => expect(current(host)).toEqual([]));
    await userEvent.click(link);
    await SiteDocsFixture.untilAsync(() => expect(Math.abs(target.getBoundingClientRect().top - bandBottom(host))).toBeLessThanOrEqual(1));
  });

  it("scrolls to the section a link in the page's own text names, puts its anchor in the address, and does so again for the same link", async () => {
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LINK));
    await settledAsync(host);
    const link = SiteDocsFixture.byText(host, ".nol-site-docs-page-body a", SiteDocsSampleFixture.SECTION_LINK);
    const target = DomFixture.one(host, "#your-first-chat");
    const reachedAsync = (): Promise<void> => SiteDocsFixture.untilAsync(() => expect(Math.abs(target.getBoundingClientRect().top - bandBottom(host))).toBeLessThanOrEqual(1));

    await userEvent.click(link);
    await reachedAsync();
    expect(TestBed.inject(Router).url).toBe(`${SiteDocsSampleFixture.LINK}#your-first-chat`);

    window.scrollTo(0, 0);
    await SiteDocsFixture.untilAsync(() => expect(current(host)).toEqual([]));
    await userEvent.click(link);
    await reachedAsync();
  });

  it("lands on the section an address's anchor names, just below the header's search band, and keeps it there as the page above it grows", async () => {
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(`${SiteDocsSampleFixture.LINK}#your-first-chat`));
    await settledAsync(host);
    const target = DomFixture.one(host, "#your-first-chat");
    expect(document.documentElement.scrollHeight - target.getBoundingClientRect().top - window.scrollY).toBeGreaterThanOrEqual(window.innerHeight);

    await SiteDocsFixture.untilAsync(() => expect(Math.abs(target.getBoundingClientRect().top - bandBottom(host))).toBeLessThanOrEqual(1));
    expect(window.scrollY).toBeGreaterThan(0);

    DomFixture.one(host, "main h1").style.paddingBlockStart = "20rem";
    await SiteDocsFixture.untilAsync(() => expect(Math.abs(target.getBoundingClientRect().top - bandBottom(host))).toBeLessThanOrEqual(1));
  });

  it("keeps a reached section in its place by itself, as the page above it grows and as a font loads, in a browser that holds none", async () => {
    document.documentElement.style.overflowAnchor = "none";
    try {
      const host = DomFixture.host(await SiteDocsFixture.renderAsync(`${SiteDocsSampleFixture.LINK}#your-first-chat`));
      await settledAsync(host);
      const target = DomFixture.one(host, "#your-first-chat");
      const reachedAsync = (): Promise<void> => SiteDocsFixture.untilAsync(() => expect(Math.abs(target.getBoundingClientRect().top - bandBottom(host))).toBeLessThanOrEqual(1));
      await reachedAsync();

      DomFixture.one(host, "main h1").style.paddingBlockStart = "20rem";
      expect(target.getBoundingClientRect().top).toBeGreaterThan(bandBottom(host) + 100);
      await reachedAsync();

      window.scrollTo(0, 0);
      document.fonts.dispatchEvent(new Event("loadingdone"));
      await reachedAsync();
    } finally {
      document.documentElement.style.removeProperty("overflow-anchor");
    }
  });

  it("lets a reached section go once the page is opened without its anchor", async () => {
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(`${SiteDocsSampleFixture.LINK}#your-first-chat`));
    await settledAsync(host);
    await SiteDocsFixture.untilAsync(() => expect(window.scrollY).toBeGreaterThan(0));

    window.scrollTo(0, 0);
    await TestBed.inject(Router).navigateByUrl(SiteDocsSampleFixture.LINK);

    expect(window.scrollY).toBe(0);
  });

  it("stops hearing the page once it is gone", async () => {
    const added = vi.spyOn(document, "addEventListener");
    const removed = vi.spyOn(document, "removeEventListener");
    try {
      const fixture = await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LINK);
      const heard = added.mock.calls.filter(([name]) => ["scroll", "wheel", "touchstart"].includes(name)).map(([name, listener]) => [name, listener]);
      expect(heard.map(([name]) => name)).toEqual(expect.arrayContaining(["scroll", "wheel", "touchstart"]));

      fixture.destroy();

      expect(removed.mock.calls.map(([name, listener]) => [name, listener])).toEqual(expect.arrayContaining(heard));
    } finally {
      added.mockRestore();
      removed.mockRestore();
    }
  });

  it("marks the section being read as the page scrolls, and the last one in view at the page's end", async () => {
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LINK));
    await settledAsync(host);
    const section = targetOf(SiteDocsFixture.byText(host, ".nol-site-docs-outline-link", "Your first chat"));

    expect(current(host)).toEqual([]);
    window.scrollTo(0, section.getBoundingClientRect().top + window.scrollY);
    await SiteDocsFixture.untilAsync(() => expect(current(host)).toEqual(["Your first chat"]));

    window.scrollTo(0, document.documentElement.scrollHeight);
    await SiteDocsFixture.untilAsync(() => expect(current(host)).toEqual(["Next steps"]));
  });

  it("slides one accent bar from link to link over the current link's edge, with no rail under the links, drawing none until a section is read", async () => {
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LINK));
    await settledAsync(host);
    const expectOnCurrent = (): void => {
      const marker = DomFixture.one(host, ".nol-site-docs-outline-marker");
      marker.getAnimations().forEach(t => t.finish());
      const bar = marker.getBoundingClientRect();
      const link = DomFixture.one(host, ".nol-site-docs-outline-current").getBoundingClientRect();

      expect([bar.top - link.top, bar.height - link.height, bar.left - link.left]).toEqual([0, 0, 0]);
      expect([marker.getAttribute("aria-hidden"), getComputedStyle(marker).transitionProperty]).toEqual(["true", "translate, block-size"]);
    };

    expect(host.querySelector(".nol-site-docs-outline-marker")).toBeNull();
    expect(links(host).map(t => getComputedStyle(t).borderInlineStartColor)).toEqual(links(host).map(() => "rgba(0, 0, 0, 0)"));
    window.scrollTo(0, targetOf(SiteDocsFixture.byText(host, ".nol-site-docs-outline-link", "Your first chat")).getBoundingClientRect().top + window.scrollY);
    await SiteDocsFixture.untilAsync(() => expect(current(host)).toEqual(["Your first chat"]));
    await SiteDocsFixture.untilAsync(expectOnCurrent);
    window.scrollTo(0, document.documentElement.scrollHeight);
    await SiteDocsFixture.untilAsync(() => expect(current(host)).toEqual(["Next steps"]));
    await SiteDocsFixture.untilAsync(expectOnCurrent);
  });

  it("keeps the accent bar on the current link as a link above it grows", async () => {
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LINK));
    await settledAsync(host);
    window.scrollTo(0, targetOf(SiteDocsFixture.byText(host, ".nol-site-docs-outline-link", "Your first chat")).getBoundingClientRect().top + window.scrollY);
    await SiteDocsFixture.untilAsync(() => expect(current(host)).toEqual(["Your first chat"]));

    SiteDocsFixture.byText(host, ".nol-site-docs-outline-link", "Before you start").style.paddingBlock = "2rem";

    await SiteDocsFixture.untilAsync(() => {
      const marker = DomFixture.one(host, ".nol-site-docs-outline-marker");
      marker.getAnimations().forEach(t => t.finish());
      expect(marker.getBoundingClientRect().top).toBe(DomFixture.one(host, ".nol-site-docs-outline-current").getBoundingClientRect().top);
    });
  });

  it("moves the accent bar from link to link at once when the system asks for reduced motion", async () => {
    await EmulatedMediaFixture.emulateAsync("prefers-reduced-motion", "reduce");
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LINK));
    await settledAsync(host);
    const expectOnCurrentAtOnce = (): void => {
      const marker = DomFixture.one(host, ".nol-site-docs-outline-marker");
      const bar = marker.getBoundingClientRect();
      const link = DomFixture.one(host, ".nol-site-docs-outline-current").getBoundingClientRect();

      expect([getComputedStyle(marker).transitionProperty, marker.getAnimations().length]).toEqual(["none", 0]);
      expect([bar.top - link.top, bar.height - link.height]).toEqual([0, 0]);
    };

    window.scrollTo(0, targetOf(SiteDocsFixture.byText(host, ".nol-site-docs-outline-link", "Your first chat")).getBoundingClientRect().top + window.scrollY);
    await SiteDocsFixture.untilAsync(() => expect(current(host)).toEqual(["Your first chat"]));
    await SiteDocsFixture.untilAsync(expectOnCurrentAtOnce);
    window.scrollTo(0, document.documentElement.scrollHeight);
    await SiteDocsFixture.untilAsync(() => expect(current(host)).toEqual(["Next steps"]));
    await SiteDocsFixture.untilAsync(expectOnCurrentAtOnce);
  });

  it("marks the section being read in Highlight under forced colors, and draws no rail by the others", async () => {
    await ForcedColorsFixture.activateAsync();
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LINK));
    await settledAsync(host);
    window.scrollTo(0, targetOf(SiteDocsFixture.byText(host, ".nol-site-docs-outline-link", "Your first chat")).getBoundingClientRect().top + window.scrollY);
    await SiteDocsFixture.untilAsync(() => expect(current(host)).toEqual(["Your first chat"]));
    const highlight = ForcedColorsFixture.resolve("Highlight");
    const canvas = ForcedColorsFixture.resolve("Canvas");

    expect(links(host).map(t => getComputedStyle(t).borderInlineStartColor))
      .toEqual(links(host).map(t => t.textContent.trim() === "Your first chat" ? highlight : canvas));
    expect(getComputedStyle(DomFixture.one(host, ".nol-site-docs-outline-marker")).display).toBe("none");
  });

  it("stops holding a reached section once the reader scrolls", async () => {
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(`${SiteDocsSampleFixture.LINK}#your-first-chat`));
    await settledAsync(host);
    const target = DomFixture.one(host, "#your-first-chat");
    expect(document.documentElement.scrollHeight - target.getBoundingClientRect().top - window.scrollY).toBeGreaterThanOrEqual(window.innerHeight);
    await SiteDocsFixture.untilAsync(() => expect(Math.abs(target.getBoundingClientRect().top - bandBottom(host))).toBeLessThanOrEqual(1));

    document.dispatchEvent(new WheelEvent("wheel", { bubbles: true }));
    window.scrollTo(0, 0);
    DomFixture.one(host, "main h1").append(document.createTextNode(" "));

    await SiteDocsFixture.untilAsync(() => expect(current(host)).toEqual([]));
    expect(window.scrollY).toBe(0);
  });

  const addHeading = (host: HTMLElement, title: string, place: InsertPosition): HTMLElement => {
    const heading = document.createElement("p");
    heading.className = "nol-markdown-heading";
    heading.setAttribute("role", "heading");
    heading.setAttribute("aria-level", "2");
    heading.textContent = title;
    DomFixture.one(host, "#your-first-chat").insertAdjacentElement(place, heading);
    return heading;
  };

  it("reaches a section that comes to the page after its address, and leaves the reader's place alone once the reader has scrolled before that", async () => {
    document.documentElement.style.overflowAnchor = "none";
    try {
      const host = DomFixture.host(await SiteDocsFixture.renderAsync(`${SiteDocsSampleFixture.LINK}#late-section`));
      await settledAsync(host);
      const late = addHeading(host, "Late section", "beforebegin");
      await SiteDocsFixture.untilAsync(() => expect(Math.abs(late.getBoundingClientRect().top - bandBottom(host))).toBeLessThanOrEqual(1));

      await TestBed.inject(Router).navigateByUrl(`${SiteDocsSampleFixture.LINK}#later-section`);
      document.dispatchEvent(new WheelEvent("wheel", { bubbles: true }));
      window.scrollTo(0, 120);
      addHeading(host, "Later section", "beforebegin");
      await SiteDocsFixture.untilAsync(() => expect(titles(host)).toContain("Later section"));
      expect(window.scrollY).toBe(120);

      addHeading(host, "Last section", "beforebegin").style.paddingBlockStart = "20rem";
      await SiteDocsFixture.untilAsync(() => expect(titles(host)).toContain("Last section"));
      expect(window.scrollY).toBe(120);
    } finally {
      document.documentElement.style.removeProperty("overflow-anchor");
    }
  });

  it("stands 14rem wide to the right of the page at a desktop width, its title at its padding's edge inside the window, and is hidden at a phone width", async () => {
    await SiteDocsFixture.viewAsync(1920, 1080);
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LINK));
    await settledAsync(host);
    const rem = SiteDocsFixture.rem();
    const outline = DomFixture.one(host, "nol-site-docs-outline");
    const main = DomFixture.one(host, "main");
    const box = outline.getBoundingClientRect();
    const style = getComputedStyle(outline);
    const title = DomFixture.one(outline, ".nol-site-docs-outline-title").getBoundingClientRect();

    expect(box.left).toBeGreaterThanOrEqual(main.getBoundingClientRect().right);
    expect(box.right).toBeLessThanOrEqual(document.documentElement.clientWidth);
    expect(box.width / rem).toBeCloseTo(14, 2);
    expect((title.left - box.left - Number.parseFloat(style.paddingInlineStart)) / rem).toBeCloseTo(0, 2);
    expect((title.top - box.top - Number.parseFloat(style.paddingBlockStart)) / rem).toBeCloseTo(0, 2);
    expect(SiteDocsFixture.overflowWidth()).toBe(0);

    await SiteDocsFixture.viewAsync(SiteDocsFixture.PHONE_WIDTH, SiteDocsFixture.PHONE_HEIGHT);
    await SiteDocsFixture.untilAsync(() => expect(getComputedStyle(outline).display).toBe("none"));
    expect(main.getBoundingClientRect().right).toBe(document.documentElement.clientWidth);
    expect(SiteDocsFixture.overflowWidth()).toBe(0);
  });
});
