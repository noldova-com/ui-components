/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Location } from "@angular/common";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import type { MockInstance } from "vitest";
import { userEvent } from "vitest/browser";

import { MarkdownViewComponent } from "../../../../src/app/components/markdown-view/markdown-view.component";
import { SiteDocsLinksDirective } from "../../../../src/app/components/site-docs/site-docs-links.directive";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { SiteDocsSampleFixture } from "../../../fixtures/site-docs-sample.fixture";
import { SiteDocsFixture } from "../../../fixtures/site-docs.fixture";

@Component({
  selector: "test-page",
  template: ""
})
class PageComponent {}

@Component({
  selector: "test-site-docs-links",
  imports: [SiteDocsLinksDirective, MarkdownViewComponent],
  template: `<nol-markdown-view [nolSiteDocsLinks]="site" [text]="text" />`
})
class SiteDocsLinksHostComponent {
  public readonly site: string = SiteDocsSampleFixture.SITE;
  public readonly text: string = [
    `[install](${SiteDocsSampleFixture.SITE}install)`,
    `[slashed](${SiteDocsSampleFixture.SITE}install/)`,
    `[section](${SiteDocsSampleFixture.SITE}install#on-linux)`,
    `[home](${SiteDocsSampleFixture.SITE})`,
    `[unlisted](${SiteDocsSampleFixture.SITE}no-such-page)`,
    `[deeper](${SiteDocsSampleFixture.SITE}install/more)`,
    "[elsewhere](https://example.com/a)"
  ].join(" ");
}

describe("SiteDocsLinksDirective", () => {
  const renderAsync = async (): Promise<HTMLElement> => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: "install", component: PageComponent }, { path: "", component: PageComponent }, { path: "**", component: PageComponent }]),
      provideMarkdown()] });
    const fixture = TestBed.createComponent(SiteDocsLinksHostComponent);
    await fixture.whenStable();
    const host = DomFixture.host(fixture);
    await SiteDocsFixture.untilAsync(() => expect(DomFixture.all(host, "a").length).toBe(7));
    return host;
  };

  const opened = (): MockInstance<Window["open"]> => vi.spyOn(window, "open").mockReturnValue(null);

  const click = (link: HTMLElement, init: MouseEventInit = {}): void => {
    link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));
  };

  const router = (): Router => TestBed.inject(Router);

  const external = (path: string): string => TestBed.inject(Location).prepareExternalUrl(path);

  afterEach(async () => {
    vi.restoreAllMocks();
    await SiteDocsFixture.resetAsync();
  });

  it("opens a page of the site in this tab on a click, through the router, with or without its trailing slash", async () => {
    const host = await renderAsync();
    const open = opened();

    click(SiteDocsFixture.byText(host, "a", "install"));
    await SiteDocsFixture.routedAsync("/install");
    await router().navigateByUrl("/elsewhere");
    click(SiteDocsFixture.byText(host, "a", "slashed"));
    await SiteDocsFixture.routedAsync("/install");

    expect(open).not.toHaveBeenCalled();
  });

  it("opens the site's home page in this tab on a click", async () => {
    const host = await renderAsync();
    const open = opened();
    await router().navigateByUrl("/install");

    click(SiteDocsFixture.byText(host, "a", "home"));

    await SiteDocsFixture.routedAsync("/");
    expect(open).not.toHaveBeenCalled();
  });

  it("opens a page at its top, wherever this one was scrolled to", async () => {
    const host = await renderAsync();
    host.style.blockSize = "400vh";
    window.scrollTo(0, 200);
    expect(window.scrollY).toBe(200);

    click(SiteDocsFixture.byText(host, "a", "install"));

    await SiteDocsFixture.untilAsync(() => expect(window.scrollY).toBe(0));
  });

  it("opens a section on a page of the site, keeping the anchor, on Enter", async () => {
    const host = await renderAsync();
    const open = opened();

    SiteDocsFixture.byText(host, "a", "section").dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter" }));

    await SiteDocsFixture.routedAsync("/install#on-linux");
    expect(open).not.toHaveBeenCalled();
  });

  it("opens a page of the site in a new tab on a Ctrl click, leaving this tab where it is", async () => {
    const host = await renderAsync();
    const open = opened();

    click(SiteDocsFixture.byText(host, "a", "install"), { ctrlKey: true });

    expect(open.mock.calls).toEqual([[external("/install"), "_blank", "noopener"]]);
    expect(router().url).toBe("/");
  });

  it("opens a page of the site in one new tab on a middle click, keeping the browser from opening its own, and leaves this tab where it is", async () => {
    const host = await renderAsync();
    const open = opened();
    const clicks: MouseEvent[] = [];
    const record = (event: MouseEvent): void => {
      clicks.push(event);
    };
    document.addEventListener("auxclick", record);

    try {
      await userEvent.click(SiteDocsFixture.byText(host, "a", "install"), { button: "middle" });
      await SiteDocsFixture.untilAsync(() => expect(clicks.length).toBe(1));
    } finally {
      document.removeEventListener("auxclick", record);
    }

    expect(open.mock.calls).toEqual([[external("/install"), "_blank", "noopener"]]);
    expect(clicks.map(t => t.defaultPrevented)).toEqual([true]);
    expect(router().url).toBe("/");
  });

  it("opens an address of the site with no page here, one deeper than a page, and any other address, at that address in a new tab", async () => {
    const host = await renderAsync();
    const open = opened();

    click(SiteDocsFixture.byText(host, "a", "unlisted"));
    click(SiteDocsFixture.byText(host, "a", "deeper"));
    click(SiteDocsFixture.byText(host, "a", "elsewhere"));

    expect(open.mock.calls).toEqual([[`${SiteDocsSampleFixture.SITE}no-such-page`, "_blank", "noopener"], [`${SiteDocsSampleFixture.SITE}install/more`, "_blank", "noopener"],
      ["https://example.com/a", "_blank", "noopener"]]);
    expect(router().url).toBe("/");
  });
});
