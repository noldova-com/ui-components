/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { type Route, Router, provideRouter, withComponentInputBinding } from "@angular/router";
import { onTestFinished } from "vitest";
import { userEvent } from "vitest/browser";

import "@noldova/context.core";

import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { SiteDocsHostComponent } from "../../../fixtures/site-docs-host.component";
import { SiteDocsReadyPageComponent } from "../../../fixtures/site-docs-ready-page.component";
import { SiteDocsSampleFixture } from "../../../fixtures/site-docs-sample.fixture";
import { SiteDocsFixture } from "../../../fixtures/site-docs.fixture";

describe("SiteDocsComponent", () => {
  const heading = (fixture: ComponentFixture<SiteDocsHostComponent>): string => DomFixture.one(DomFixture.host(fixture), "main h1").textContent.trim();

  afterEach(() => SiteDocsFixture.resetAsync());

  it("follows the header's and footer's links to the site's own pages through the router, with or without a closing slash, and leaves other sites' links, new-tab links, the page's own anchors, handled and modified clicks and clicks off a link to the browser", async () => {
    const fixture = await SiteDocsFixture.renderAsync("/");
    const host = DomFixture.host(fixture);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, "navigateByUrl");
    const clickOn = (target: EventTarget, init: MouseEventInit, isPrevented: boolean = false): boolean => {
      const event = new MouseEvent("click", { bubbles: true, cancelable: true, ...init });
      if (isPrevented)
        target.addEventListener("click", t => t.preventDefault(), { once: true });
      window.addEventListener("click", t => t.preventDefault(), { once: true });
      target.dispatchEvent(event);
      return navigate.mock.calls.length > 0;
    };

    await userEvent.click(SiteDocsFixture.byText(host, "nol-site-footer a", "Changelog"));
    await SiteDocsFixture.routedAsync("/changelog");
    expect(heading(fixture)).toBe("Changelog");
    await userEvent.click(SiteDocsFixture.byText(host, "nol-site-footer a", "Privacy"));
    await SiteDocsFixture.routedAsync("/privacy");
    await userEvent.click(DomFixture.one(host, "nol-site-header .nol-site-lockup-link"));
    await SiteDocsFixture.routedAsync("/");
    navigate.mockClear();

    const notes = SiteDocsFixture.byText(host, "nol-site-footer a", "Changelog");
    const newTab = SiteDocsFixture.byText(host, "nol-site-footer a", "Download");
    newTab.setAttribute("target", "_blank");
    const text = document.createTextNode("Example");
    DomFixture.one(host, "nol-site-footer").append(text);

    expect([
      clickOn(SiteDocsFixture.byText(host, "nol-site-header .nol-site-nav-link", "Website"), {}),
      clickOn(notes, { ctrlKey: true }),
      clickOn(notes, { metaKey: true }),
      clickOn(notes, { shiftKey: true }),
      clickOn(notes, { altKey: true }),
      clickOn(notes, { button: 1 }),
      clickOn(notes, {}, true),
      clickOn(newTab, {}),
      clickOn(text, {}),
      clickOn(DomFixture.one(host, "nol-site-footer"), {}),
      clickOn(DomFixture.one(host, "nol-site-header .nol-site-skip"), {}),
      clickOn(DomFixture.one(host, "main h1"), {})
    ]).toEqual(Array(12).fill(false));
  });

  it("puts the menu beside the page on a desktop, with no menu button, and behind a closed menu button on a phone", async () => {
    const host = DomFixture.host(await SiteDocsFixture.renderAsync("/"));
    const menu = DomFixture.one(host, "#nol-site-docs-menu");
    const main = DomFixture.one(host, "main");
    const button = DomFixture.one(host, "button.nol-site-docs-menu-button");

    expect(menu.getBoundingClientRect().right).toBeLessThanOrEqual(main.getBoundingClientRect().left);
    expect(getComputedStyle(DomFixture.one(host, "nol-site-docs-pages-bar")).display).toBe("none");
    expect(button.getBoundingClientRect().width).toBe(0);

    await SiteDocsFixture.viewAsync(SiteDocsFixture.PHONE_WIDTH, SiteDocsFixture.PHONE_HEIGHT);
    await SiteDocsFixture.untilAsync(() => expect(getComputedStyle(menu).display).toBe("none"));
    expect(button.getBoundingClientRect().width).toBeGreaterThan(0);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(button.getAttribute("aria-controls")).toBe(menu.id);
  });

  it("lists the groups in their order, each page once under its group's quiet heading, and the first group with none", async () => {
    const nav = DomFixture.one(DomFixture.host(await SiteDocsFixture.renderAsync("/")), "#nol-site-docs-menu");
    const lists = DomFixture.all(nav, ".nol-site-docs-menu-list");
    const headings = DomFixture.all(nav, "nol-section-header");

    expect(nav.getAttribute("aria-label")).toBe("Pages");
    expect(headings.map(t => [t.textContent.trim(), t.getAttribute("role"), t.getAttribute("aria-level"), t.classList.contains("nol-section-header-quiet")]))
      .toEqual([["Providers", "heading", "2", true], ["Reference", "heading", "2", true]]);
    expect(nav.firstElementChild).toBe(lists[0]);
    expect(lists.map(t => DomFixture.all(t, "a").map(u => u.textContent.trim()))).toEqual(SiteDocsSampleFixture.GROUPS.map(t => t.pages.map(u => u.title)));
    expect(DomFixture.all(nav, "a").map(t => t.getAttribute("href"))).toEqual(SiteDocsSampleFixture.PAGES.map(t => t.link));
  });

  it("marks only the shown page's link current, and moves the mark to the page a link opens", async () => {
    const fixture = await SiteDocsFixture.renderAsync("/");
    const nav = DomFixture.one(DomFixture.host(fixture), "#nol-site-docs-menu");
    const marked = (): readonly string[] => DomFixture.all(nav, "[aria-current=page].nol-site-docs-menu-current").map(t => t.textContent.trim());

    expect(marked()).toEqual([SiteDocsSampleFixture.HOME]);
    const link = SiteDocsFixture.byText(nav, "a", "Install");
    await userEvent.click(link);
    await SiteDocsFixture.untilAsync(() => expect(heading(fixture)).toBe("Install"));

    expect(marked()).toEqual(["Install"]);
    expect(document.activeElement).toBe(link);
  });

  it.each(["/install#windows", "/install?from=home", "/install?from=home#windows"])("marks the page that is open already at %s as the shell comes, and keeps it marked from section to section", async url => {
    TestBed.configureTestingModule({ providers: [provideRouter([...SiteDocsSampleFixture.ROUTES], withComponentInputBinding()), provideMarkdown()] });
    await TestBed.inject(Router).navigateByUrl(url);
    const fixture = TestBed.createComponent(SiteDocsHostComponent);
    await fixture.whenStable();
    const host = DomFixture.host(fixture);
    const marked = (): readonly (readonly string[])[] => ["[aria-current=page]", ".nol-site-docs-menu-current"].map(t => DomFixture.all(host, `#nol-site-docs-menu ${t}`).map(u => u.textContent.trim()));

    expect(marked()).toEqual([["Install"], ["Install"]]);
    (await SiteDocsFixture.untilAsync(() => SiteDocsFixture.byText(host, ".nol-site-docs-outline-link", "Checking a download"))).click();
    await SiteDocsFixture.routedAsync(`${url.replace(/#.*/u, "")}#checking-a-download`);
    await fixture.whenStable();
    expect(marked()).toEqual([["Install"], ["Install"]]);
  });

  it("sets the root's header height as it first renders, before a frame lets the header's size be observed", () => {
    const root = document.documentElement;
    root.style.removeProperty(SiteDocsFixture.HEADER_HEIGHT);
    TestBed.configureTestingModule({ providers: [provideRouter([...SiteDocsSampleFixture.ROUTES]), provideMarkdown()] });
    const fixture = TestBed.createComponent(SiteDocsHostComponent);
    fixture.detectChanges();
    const host = DomFixture.host(fixture);
    const height = DomFixture.one(host, "nol-site-header").getBoundingClientRect().height + DomFixture.one(host, ".nol-site-docs-pages-bar").getBoundingClientRect().height;

    expect(root.style.getPropertyValue(SiteDocsFixture.HEADER_HEIGHT)).toBe(`${height}px`);
  });

  it("sets the header height before it first scrolls to a section that is there from the start", async () => {
    const root = document.documentElement;
    root.style.removeProperty(SiteDocsFixture.HEADER_HEIGHT);
    const route: Route = { path: "ready", component: SiteDocsReadyPageComponent };
    TestBed.configureTestingModule({ providers: [provideRouter([route], withComponentInputBinding()), provideMarkdown()] });
    await TestBed.inject(Router).navigateByUrl(`/ready#${SiteDocsReadyPageComponent.FRAGMENT}`);
    const fixture = TestBed.createComponent(SiteDocsHostComponent);
    fixture.detectChanges();
    const page = fixture.debugElement.query(By.directive(SiteDocsReadyPageComponent)).injector.get(SiteDocsReadyPageComponent);

    expect(page.heights).not.toEqual([]);
    expect(page.heights).not.toContain(String());
  });

  it("measures the header as folded when the window narrows, with no resize loop for the browser to report", async () => {
    // The header also folds when fonts load. That can come before the sizes are observed and would hide the order this test is about.
    // A listener that is there before the header's own keeps the event from it.
    const hold = (event: Event): void => event.stopImmediatePropagation();
    document.fonts.addEventListener("loadingdone", hold);
    onTestFinished(() => document.fonts.removeEventListener("loadingdone", hold));
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(SiteDocsSampleFixture.LINK));
    const header = DomFixture.one(host, "nol-site-header");
    const bar = DomFixture.one(host, ".nol-site-docs-pages-bar");
    const tall = document.head.appendChild(document.createElement("style"));
    tall.textContent = "nol-site-header:not(.nol-site-header-collapsed) { padding-bottom: 1rem; }";
    const wide = header.getBoundingClientRect().height;
    let folded = wide;
    const errors: string[] = [];
    const keep = (event: ErrorEvent): void => {
      errors.push(event.message);
    };
    window.addEventListener("error", keep);
    try {
      await SiteDocsFixture.viewAsync(SiteDocsFixture.PHONE_WIDTH, SiteDocsFixture.PHONE_HEIGHT);
      await SiteDocsFixture.untilAsync(() => {
        const headerHeight = header.getBoundingClientRect().height;
        const barHeight = bar.getBoundingClientRect().height;
        expect(barHeight).toBeGreaterThan(0);
        expect(document.documentElement.style.getPropertyValue(SiteDocsFixture.HEADER_HEIGHT)).toBe(`${headerHeight + barHeight}px`);
      });
      folded = header.getBoundingClientRect().height;
    }
    finally {
      window.removeEventListener("error", keep);
      tall.remove();
    }

    expect(folded).toBeLessThan(wide);
    expect(errors).toEqual([]);
  });

  it("takes the header height off the root when it goes", async () => {
    const fixture = await SiteDocsFixture.renderAsync("/");
    const root = document.documentElement;
    await SiteDocsFixture.untilAsync(() => expect(root.style.getPropertyValue(SiteDocsFixture.HEADER_HEIGHT)).not.toBe(String()));

    fixture.destroy();

    expect(root.style.getPropertyValue(SiteDocsFixture.HEADER_HEIGHT)).toBe(String());
  });

  it("leaves the header height to whatever replaced it once the shell is out of the page, as a development server's swap leaves it", async () => {
    const fixture = await SiteDocsFixture.renderAsync("/");
    const root = document.documentElement;
    const host = DomFixture.host(fixture);
    const header = DomFixture.one(host, "nol-site-header");
    await SiteDocsFixture.untilAsync(() => expect(root.style.getPropertyValue(SiteDocsFixture.HEADER_HEIGHT)).not.toBe(String()));
    root.style.setProperty(SiteDocsFixture.HEADER_HEIGHT, "1px");
    const removed = new Promise<void>(resolve => {
      const sizes = new ResizeObserver(() => {
        sizes.disconnect();
        resolve();
      });
      sizes.observe(header);
    });

    host.remove();
    await removed;

    expect(root.style.getPropertyValue(SiteDocsFixture.HEADER_HEIGHT)).toBe("1px");
  });

  it("opens and closes the menu from the keyboard, and Escape closes it with the focus back on its button", async () => {
    await SiteDocsFixture.viewAsync(SiteDocsFixture.PHONE_WIDTH, SiteDocsFixture.PHONE_HEIGHT);
    const host = DomFixture.host(await SiteDocsFixture.renderAsync("/"));
    const menu = DomFixture.one(host, "#nol-site-docs-menu");
    const button = DomFixture.one(host, "button.nol-site-docs-menu-button");

    button.focus();
    await userEvent.keyboard("{Enter}");
    await SiteDocsFixture.untilAsync(() => expect(button.getAttribute("aria-expanded")).toBe("true"));
    await userEvent.keyboard(" ");
    await SiteDocsFixture.untilAsync(() => expect(button.getAttribute("aria-expanded")).toBe("false"));

    await userEvent.keyboard("{Enter}");
    await SiteDocsFixture.untilAsync(() => expect(getComputedStyle(menu).display).toBe("grid"));
    SiteDocsFixture.byText(menu, "a", "Install").focus();
    await userEvent.keyboard("{Escape}");

    await SiteDocsFixture.untilAsync(() => expect(button.getAttribute("aria-expanded")).toBe("false"));
    expect(document.activeElement).toBe(button);
  });

  it("closes the menu on Escape with the focus still on its button, and leaves the focus alone on Escape while it is closed", async () => {
    await SiteDocsFixture.viewAsync(SiteDocsFixture.PHONE_WIDTH, SiteDocsFixture.PHONE_HEIGHT);
    const host = DomFixture.host(await SiteDocsFixture.renderAsync("/"));
    const menu = DomFixture.one(host, "#nol-site-docs-menu");
    const button = DomFixture.one(host, "button.nol-site-docs-menu-button");

    await userEvent.click(button);
    await SiteDocsFixture.untilAsync(() => expect(getComputedStyle(menu).display).toBe("grid"));
    expect(document.activeElement).toBe(button);
    await userEvent.keyboard("{Escape}");
    await SiteDocsFixture.untilAsync(() => expect([button.getAttribute("aria-expanded"), getComputedStyle(menu).display]).toEqual(["false", "none"]));
    expect(document.activeElement).toBe(button);

    await SiteDocsFixture.viewAsync(SiteDocsFixture.DESKTOP_WIDTH, SiteDocsFixture.DESKTOP_HEIGHT);
    const link = SiteDocsFixture.byText(menu, "a", "Install");
    await SiteDocsFixture.untilAsync(() => expect(getComputedStyle(menu).display).toBe("grid"));
    link.focus();
    await userEvent.keyboard("{Escape}");
    expect(document.activeElement).toBe(link);
  });

  it.each([["another page", "Install"], ["the page already shown", SiteDocsSampleFixture.HOME]])(
    "closes the menu and moves the focus to the page's heading when a phone reader chooses %s", async (_case, title) => {
      await SiteDocsFixture.viewAsync(SiteDocsFixture.PHONE_WIDTH, SiteDocsFixture.PHONE_HEIGHT);
      const host = DomFixture.host(await SiteDocsFixture.renderAsync("/"));
      const menu = DomFixture.one(host, "#nol-site-docs-menu");
      const button = DomFixture.one(host, "button.nol-site-docs-menu-button");

      await userEvent.click(button);
      await SiteDocsFixture.untilAsync(() => expect(getComputedStyle(menu).display).toBe("grid"));
      await userEvent.click(SiteDocsFixture.byText(menu, "a", title));

      await SiteDocsFixture.untilAsync(() => expect(document.activeElement?.tagName).toBe("H1"));
      expect(document.activeElement?.textContent?.trim()).toBe(title);
      expect(button.getAttribute("aria-expanded")).toBe("false");
      expect(getComputedStyle(menu).display).toBe("none");
    });

  it("reaches a page from a search for its title", async () => {
    const fixture = await SiteDocsFixture.renderAsync("/");
    const host = DomFixture.host(fixture);

    await userEvent.fill(DomFixture.one(host, "input[type=search]"), "acp");
    await SiteDocsFixture.untilAsync(() => expect(DomFixture.all(host, ".nol-site-docs-search-title").map(t => t.textContent.trim())[0]).toBe("ACP agents"));
    await userEvent.click(SiteDocsFixture.byText(host, ".nol-site-docs-search-title", "ACP agents"));

    await SiteDocsFixture.untilAsync(() => expect(heading(fixture)).toBe("ACP agents"));
    expect(host.querySelector(".nol-site-docs-search-results")).toBeNull();
  });

  it("takes turns with the header's menu on a phone", async () => {
    await SiteDocsFixture.viewAsync(SiteDocsFixture.PHONE_WIDTH, SiteDocsFixture.PHONE_HEIGHT);
    const host = DomFixture.host(await SiteDocsFixture.renderAsync("/install"));
    const siteButton = DomFixture.one(host, "nol-site-header .nol-site-menu-button");
    const pagesButton = DomFixture.one(host, "button.nol-site-docs-menu-button");
    const open = (): readonly (string | null)[] => [pagesButton, siteButton].map(t => t.getAttribute("aria-expanded"));

    await userEvent.click(pagesButton);
    await SiteDocsFixture.untilAsync(() => expect(open()).toEqual(["true", "false"]));
    await userEvent.click(siteButton);
    await SiteDocsFixture.untilAsync(() => expect(open()).toEqual(["false", "true"]));
    expect(getComputedStyle(DomFixture.one(host, "#nol-site-docs-menu")).display).toBe("none");
    await userEvent.click(pagesButton);
    await SiteDocsFixture.untilAsync(() => expect(open()).toEqual(["true", "false"]));
  });
});
