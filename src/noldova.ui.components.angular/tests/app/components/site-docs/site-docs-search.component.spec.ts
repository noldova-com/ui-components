/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ApplicationRef, type EnvironmentProviders, type Provider } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { userEvent } from "vitest/browser";

import { SiteDocsSearchComponent } from "../../../../src/app/components/site-docs/site-docs-search.component";
import { MarkdownViewTokens } from "../../../../src/app/models/markdown-view-tokens";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { PointerFixture } from "../../../../src/testing/services/pointer-fixture";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { SiteDocsSampleFixture } from "../../../fixtures/site-docs-sample.fixture";
import { SiteDocsFixture } from "../../../fixtures/site-docs.fixture";

describe("SiteDocsSearchComponent", () => {
  afterEach(async () => {
    await SiteDocsFixture.resetAsync();
  });

  const renderAsync = async (markdown: readonly (EnvironmentProviders | Provider)[] = [provideMarkdown()]): Promise<HTMLElement> => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: "**", children: [] }]), ...markdown] });
    const fixture = TestBed.createComponent(SiteDocsSearchComponent);
    fixture.componentRef.setInput("groups", SiteDocsSampleFixture.GROUPS);
    fixture.componentRef.setInput("contentId", "docs-main");
    await fixture.whenStable();
    return DomFixture.host(fixture);
  };

  const results = (host: HTMLElement): readonly string[] => DomFixture.all(host, ".nol-site-docs-search-title").map(t => t.textContent.trim());

  const field = (host: HTMLElement): HTMLInputElement => DomFixture.oneOf(host, "input", HTMLInputElement);

  it("lists no results until something is typed", async () => {
    const host = await renderAsync();

    expect(host.querySelector(".nol-site-docs-search-results")).toBeNull();
  });

  it("passes its own focus on to the field", async () => {
    const host = await renderAsync();

    host.focus();

    expect(document.activeElement).toBe(field(host));
  });

  it("lists the page whose title matches first, linked to the page's top", async () => {
    const host = await renderAsync();

    await userEvent.type(field(host), "acp");
    await SiteDocsFixture.untilAsync(() => expect(results(host)[0]).toBe("ACP agents"));
    expect(DomFixture.one(host, ".nol-site-docs-search-result").getAttribute("href")).toBe("/acp-agents");
    expect(DomFixture.one(host, ".nol-site-docs-search-option").querySelector(".nol-site-docs-search-section")).toBeNull();
  });

  it("matches a page by its menu group's name, whatever the case", async () => {
    const host = await renderAsync();
    const reference = SiteDocsSampleFixture.GROUPS.filter(t => t.label === "Reference").flatMap(t => t.pages.map(u => u.title));

    await userEvent.type(field(host), "REFERENCE");
    await SiteDocsFixture.untilAsync(() => expect(results(host).slice(0, reference.length)).toEqual(reference));
  });

  it("finds a word in a page's text, showing the section it is in, the text around it with the word marked, and linking to that section", async () => {
    const host = await renderAsync();

    await userEvent.type(field(host), "sha256");
    await SiteDocsFixture.untilAsync(() => expect(results(host)).toEqual(["Install"]));
    const option = DomFixture.one(host, ".nol-site-docs-search-option");
    expect([DomFixture.one(option, ".nol-site-docs-search-section").textContent.trim(), DomFixture.all(option, "mark").map(t => t.textContent)])
      .toEqual(["Checking a download", ["sha256"]]);
    expect(DomFixture.one(option, ".nol-site-docs-search-snippet").textContent).toContain("Every file on a release has a .sha256 file");
    expect(DomFixture.one(option, "a").getAttribute("href")).toBe("/install#checking-a-download");
  });

  it.each([
    [SiteDocsFixture.DESKTOP_WIDTH, SiteDocsFixture.DESKTOP_HEIGHT],
    [SiteDocsFixture.PHONE_WIDTH, SiteDocsFixture.PHONE_HEIGHT]
  ])("at %i by %i CSS pixels, stands the results right under the field at its width, and marks hits in the accent", async (width, height) => {
    AppearanceFixture.apply();
    await SiteDocsFixture.viewAsync(width, height);
    const host = await renderAsync();
    await userEvent.type(field(host), "every");
    await SiteDocsFixture.untilAsync(() => expect(DomFixture.all(host, ".nol-site-docs-search-option").length).toBeGreaterThan(1));
    const rem = SiteDocsFixture.rem();
    const box = field(host).getBoundingClientRect();
    const list = DomFixture.one(host, ".nol-site-docs-search-results").getBoundingClientRect();
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--nol-accent");
    const probe = document.createElement("span");
    probe.style.color = accent;
    document.body.append(probe);
    const accentColor = getComputedStyle(probe).color;
    probe.remove();

    expect(Math.abs(list.left - box.left) / rem).toBeLessThanOrEqual(0.01);
    expect(Math.abs(list.top - box.bottom - 0.25 * rem) / rem).toBeLessThanOrEqual(0.01);
    expect(Math.abs(list.width - box.width) / rem).toBeLessThanOrEqual(0.01);
    expect(document.elementFromPoint(list.left + list.width / 2, list.top + list.height / 2)?.closest(".nol-site-docs-search-results")).not.toBeNull();
    expect(DomFixture.all(host, ".nol-site-docs-search-match").every(t => getComputedStyle(t).color === accentColor)).toBe(true);
  });

  it("opens the active result at its section on Enter", async () => {
    const host = await renderAsync();
    await userEvent.type(field(host), "sha256");
    await SiteDocsFixture.untilAsync(() => expect(results(host)).toEqual(["Install"]));

    await userEvent.keyboard("{ArrowDown}{Enter}");
    await SiteDocsFixture.routedAsync("/install#checking-a-download");
  });

  it("says when nothing matches", async () => {
    const host = await renderAsync();

    await userEvent.type(field(host), "zqzq");
    await SiteDocsFixture.untilAsync(() => expect(DomFixture.all(host, ".nol-site-docs-search-empty").length).toBe(1));
  });

  const options = (host: HTMLElement): readonly HTMLElement[] => DomFixture.all(host, ".nol-site-docs-search-option");

  const selected = (host: HTMLElement): readonly number[] =>
    options(host).flatMap((t, index) => t.getAttribute("aria-selected") === "true" ? [index] : []);

  const typedAsync = async (host: HTMLElement, text: string): Promise<void> => {
    await PointerFixture.hoverAsync(field(host), { isForced: true });
    expect(field(host).matches(":hover")).toBe(true);
    await userEvent.type(field(host), text);
    await SiteDocsFixture.untilAsync(() => expect(options(host).length).toBeGreaterThan(1));
  };

  it("names the results list as the field's popup, open only while it shows", async () => {
    const host = await renderAsync();

    expect([field(host).getAttribute("role"), field(host).getAttribute("aria-expanded")]).toEqual(["combobox", "false"]);
    await typedAsync(host, "provider");
    expect([field(host).getAttribute("aria-expanded"), field(host).getAttribute("aria-controls")])
      .toEqual(["true", DomFixture.one(host, "[role='listbox']").id]);
  });

  it("moves the active result down and up with the arrow keys, naming it as the field's active descendant, and stops at the ends", async () => {
    const host = await renderAsync();
    await typedAsync(host, "provider");
    const last = options(host).length - 1;

    expect([selected(host), field(host).getAttribute("aria-activedescendant")]).toEqual([[], null]);
    await userEvent.keyboard("{ArrowUp}");
    expect([selected(host), field(host).getAttribute("aria-activedescendant")]).toEqual([[], null]);
    await userEvent.keyboard("{ArrowDown}");
    await SiteDocsFixture.untilAsync(() => expect(selected(host)).toEqual([0]));
    expect(field(host).getAttribute("aria-activedescendant")).toBe(options(host)[0]?.id);
    await userEvent.keyboard("{ArrowDown}");
    await SiteDocsFixture.untilAsync(() => expect(selected(host)).toEqual([1]));
    expect(field(host).getAttribute("aria-activedescendant")).toBe(options(host)[1]?.id);
    await userEvent.keyboard("{ArrowUp}{ArrowUp}{ArrowUp}");
    await SiteDocsFixture.untilAsync(() => expect(selected(host)).toEqual([0]));
    await userEvent.keyboard("{ArrowDown}".repeat(last + 2));
    await SiteDocsFixture.untilAsync(() => expect(selected(host)).toEqual([last]));
    expect(document.activeElement).toBe(field(host));
  });

  it("opens the active result's page on Enter and clears the search", async () => {
    const host = await renderAsync();
    await typedAsync(host, "provider");
    const link = String(DomFixture.all(host, ".nol-site-docs-search-result")[1]?.getAttribute("href"));

    await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    await SiteDocsFixture.routedAsync(link);
    await SiteDocsFixture.untilAsync(() => expect(host.querySelector(".nol-site-docs-search-results")).toBeNull());
    expect(field(host).value).toBe("");
  });

  it("leaves the page alone on Enter in an empty field and while no result is active", async () => {
    const host = await renderAsync();
    await userEvent.click(field(host));
    await userEvent.keyboard("{Enter}");
    expect(TestBed.inject(Router).url).toBe("/");
    await typedAsync(host, "provider");

    await userEvent.keyboard("{Enter}");
    expect(TestBed.inject(Router).url).toBe("/");
    expect(options(host).length).toBeGreaterThan(1);
  });

  it("closes the results on Escape, keeping the text, and clears the text on a second Escape", async () => {
    const host = await renderAsync();
    await typedAsync(host, "provider");

    await userEvent.keyboard("{ArrowDown}{Escape}");
    await SiteDocsFixture.untilAsync(() => expect(host.querySelector(".nol-site-docs-search-results")).toBeNull());
    expect([field(host).value, field(host).getAttribute("aria-expanded"), field(host).getAttribute("aria-activedescendant")])
      .toEqual(["provider", "false", null]);
    await userEvent.keyboard("{Escape}");
    await SiteDocsFixture.untilAsync(() => expect(field(host).value).toBe(""));
  });

  it("opens the closed results again as the visitor types on", async () => {
    const host = await renderAsync();
    await typedAsync(host, "provide");
    await userEvent.keyboard("{Escape}");
    await SiteDocsFixture.untilAsync(() => expect(options(host)).toEqual([]));

    await userEvent.keyboard("r");

    await SiteDocsFixture.untilAsync(() => expect(options(host).length).toBeGreaterThan(1));
  });

  it("scrolls the active result into view in a list taller than its place", async () => {
    AppearanceFixture.apply();
    await SiteDocsFixture.viewAsync(SiteDocsFixture.DESKTOP_WIDTH, SiteDocsFixture.SHORT_HEIGHT);
    const host = await renderAsync();
    await typedAsync(host, "e");
    const list = DomFixture.one(host, ".nol-site-docs-search-results");
    const last = options(host).length - 1;
    expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);

    await userEvent.keyboard("{ArrowDown}".repeat(last + 1));

    await SiteDocsFixture.untilAsync(() => {
      expect(selected(host)).toEqual([last]);
      expect(Number(options(host)[last]?.getBoundingClientRect().bottom)).toBeLessThanOrEqual(list.getBoundingClientRect().bottom + 1);
    });
  });

  it.each([
    ["no parser", []],
    ["a parser that didn't load", [{ provide: MarkdownViewTokens.parser, useValue: { parser: () => undefined, parserAsync: () => Promise.resolve(null) } }]]
  ])("finds titles and groups, but no text, with %s", async (_case, markdown) => {
    const host = await renderAsync(markdown);

    await userEvent.type(field(host), "sha256");
    await SiteDocsFixture.untilAsync(() => expect(DomFixture.all(host, ".nol-site-docs-search-empty").length).toBe(1));
    await userEvent.fill(field(host), "acp");
    await SiteDocsFixture.untilAsync(() => expect(results(host)).toEqual(["ACP agents"]));
  });

  it.each([
    ["isComposing", { isComposing: true }],
    ["key code 229", { keyCode: 229 }]
  ])("leaves every key to an input method that is composing, told by %s", async (_case, init) => {
    const host = await renderAsync();
    await typedAsync(host, "provider");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await SiteDocsFixture.untilAsync(() => expect(selected(host)).toEqual([1]));

    for (const key of ["ArrowDown", "ArrowUp", "Enter", "Escape"]) {
      const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
      field(host).dispatchEvent(event);
      await TestBed.inject(ApplicationRef).whenStable();

      expect([key, event.defaultPrevented, field(host).value, selected(host), TestBed.inject(Router).url]).toEqual([key, false, "provider", [1], "/"]);
    }
  });

  it("keeps the results open as the focus stays in the search, and closes them once it leaves, keeping the text", async () => {
    const host = await renderAsync();
    await typedAsync(host, "provider");
    await userEvent.keyboard("{ArrowDown}");
    await SiteDocsFixture.untilAsync(() => expect(selected(host)).toEqual([0]));

    field(host).dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: options(host)[1] ?? null }));
    await TestBed.inject(ApplicationRef).whenStable();
    expect(selected(host)).toEqual([0]);
    field(host).blur();

    await SiteDocsFixture.untilAsync(() => expect(options(host)).toEqual([]));
    expect([field(host).value, field(host).getAttribute("aria-expanded"), field(host).getAttribute("aria-activedescendant")]).toEqual(["provider", "false", null]);
  });

  it("opens the closed results again on the down arrow", async () => {
    const host = await renderAsync();
    await typedAsync(host, "provider");

    await userEvent.keyboard("{Escape}{ArrowDown}");
    await SiteDocsFixture.untilAsync(() => expect(selected(host)).toEqual([0]));
  });
});
