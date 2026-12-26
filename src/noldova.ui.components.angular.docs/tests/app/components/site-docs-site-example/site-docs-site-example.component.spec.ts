/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { Router, provideRouter, withComponentInputBinding } from "@angular/router";
import { provideCodeHighlighting } from "@noldova/ui.components.angular/code-highlighting";
import { provideMarkdown } from "@noldova/ui.components.angular/markdown";
import { userEvent } from "vitest/browser";

import { SiteDocsSiteExampleComponent } from "../../../../src/app/components/site-docs-site-example/site-docs-site-example.component.js";
import { DocsFixture } from "../../../fixtures/docs.fixture.js";

describe("SiteDocsSiteExampleComponent", () => {
  const renderAsync = async (): Promise<ComponentFixture<SiteDocsSiteExampleComponent>> => {
    TestBed.configureTestingModule({
      providers: [provideRouter(SiteDocsSiteExampleComponent.routes, withComponentInputBinding()), provideMarkdown(), provideCodeHighlighting()]
    });
    const fixture = TestBed.createComponent(SiteDocsSiteExampleComponent);
    await TestBed.inject(Router).navigateByUrl("/");
    await fixture.whenStable();
    return fixture;
  };

  afterEach(() => DocsFixture.resetAsync());

  it("runs as a site with the providers its page names: the menu, a page's own link and the footer each open their page", async () => {
    const fixture = await renderAsync();
    const host = DocsFixture.host(fixture);
    const router = TestBed.inject(Router);
    const title = (): string | undefined => host.querySelector("main h1")?.textContent?.trim();
    expect(title()).toBe("Example");
    await userEvent.click(DocsFixture.byText(host, "main a", "Install"));
    await DocsFixture.routedAsync(router, "/install");
    await fixture.whenStable();
    expect(title()).toBe("Install");
    expect(DocsFixture.all(host, "main .nol-markdown-heading[aria-level='2']").map(t => t.textContent?.trim())).toEqual(["Windows", "Linux"]);
    await userEvent.click(DocsFixture.byText(host, "nol-site-footer a", "Settings"));
    await DocsFixture.routedAsync(router, "/settings");
    await fixture.whenStable();
    expect(title()).toBe("Settings");
    await userEvent.click(DocsFixture.byText(host, "nav a", "Example"));
    await DocsFixture.routedAsync(router, "/");
    await fixture.whenStable();
    expect(title()).toBe("Example");
  });
});
