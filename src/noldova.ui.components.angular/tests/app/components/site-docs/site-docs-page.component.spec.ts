/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { Provider } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";

import { SiteDocsPageComponent } from "../../../../src/app/components/site-docs/site-docs-page.component";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { SiteDocsPage } from "../../../../src/app/models/site-docs-page";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { EmulatedMediaFixture } from "../../../fixtures/emulated-media.fixture";
import { SiteDocsSampleFixture } from "../../../fixtures/site-docs-sample.fixture";
import { SiteDocsFixture } from "../../../fixtures/site-docs.fixture";

describe("SiteDocsPageComponent", () => {
  const renderAsync = async (text: string, providers: readonly Provider[] = [], siteHref: string = SiteDocsSampleFixture.SITE): Promise<HTMLElement> => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideMarkdown(), ...providers] });
    const fixture = TestBed.createComponent(SiteDocsPageComponent);
    fixture.componentRef.setInput("page", new SiteDocsPage("Shots", "shots", text));
    fixture.componentRef.setInput("siteHref", siteHref);
    await fixture.whenStable();
    return DomFixture.host(fixture);
  };

  const shots = (host: HTMLElement): readonly string[][] => DomFixture.all(host, "img").map(t => [String(t.getAttribute("src")), t.className]);

  const links = `[Download](https://product.noldova.com/download/) and [Install](${SiteDocsSampleFixture.SITE}install) and [GitHub](https://github.com/example)`;

  const linksAsync = async (providers: readonly Provider[]): Promise<readonly (string | null)[]> => {
    const host = await renderAsync(links, providers);
    await SiteDocsFixture.untilAsync(() => expect(DomFixture.all(host, "a.nol-markdown-link")).toHaveLength(3));
    return DomFixture.all(host, "a.nol-markdown-link").map(t => t.getAttribute("href"));
  };

  afterEach(async () => {
    await EmulatedMediaFixture.resetAsync();
    await SiteDocsFixture.resetAsync();
  });

  it("links the website at production as the page writes it", async () => {
    expect(await linksAsync([])).toEqual(["https://product.noldova.com/download/", `${SiteDocsSampleFixture.SITE}install`, "https://github.com/example"]);
  });

  it.each(["sandbox", "staging"])("links the website at the %s stage, and the docs site's own pages and other sites as the page writes them", async stage => {
    expect(await linksAsync([SiteDocsFixture.stageAt(`product.${stage}.noldova.dev`)]))
      .toEqual([`https://product.${stage}.noldova.com/download/`, `${SiteDocsSampleFixture.SITE}install`, "https://github.com/example"]);
  });

  it("keeps the docs site's own pages as the page writes them when the site is one a stage has too", async () => {
    const own = "https://docs.product.noldova.com/install";
    const host = await renderAsync(`[Install](${own})`, [SiteDocsFixture.stageAt("product.staging.noldova.dev")], "https://docs.product.noldova.com/");

    await SiteDocsFixture.untilAsync(() => expect(DomFixture.all(host, "a.nol-markdown-link").map(t => t.getAttribute("href"))).toEqual([own]));
  });

  it("gives a screenshot its dark twin beside it, and marks a twin that fails to load missing", async () => {
    const host = await renderAsync("![A shot](/screenshots/a-shot.png)");
    await SiteDocsFixture.untilAsync(() => expect(shots(host)).toEqual([
      ["/screenshots/a-shot-dark.png", "nol-site-docs-shot nol-site-docs-shot-dark"],
      ["/screenshots/a-shot.png", "nol-site-docs-shot nol-site-docs-shot-light"]
    ]));

    DomFixture.one(host, ".nol-site-docs-shot-dark").dispatchEvent(new Event("error"));

    expect(shots(host)).toEqual([
      ["/screenshots/a-shot-dark.png", "nol-site-docs-shot nol-site-docs-shot-dark nol-site-docs-shot-missing"],
      ["/screenshots/a-shot.png", "nol-site-docs-shot nol-site-docs-shot-light"]
    ]);
  });

  it.each([
    ["the kept mode", (): Promise<void> => Promise.resolve(SiteDocsFixture.setMode(ThemeMode.Dark)), (): Promise<void> => Promise.resolve(SiteDocsFixture.setMode(ThemeMode.Light))],
    ["the system", (): Promise<unknown> => EmulatedMediaFixture.emulateAsync("prefers-color-scheme", "dark"), (): Promise<unknown> => EmulatedMediaFixture.emulateAsync("prefers-color-scheme", "light")]
  ])("shows one screenshot of the two: on a page dark by %s the twin, or the light one when that fails to load, and the light one on a light page", async (_case, darkAsync, lightAsync) => {
    const page = new SiteDocsPage("Shots", "shots", "![A shot](/screenshots/a-shot.png)");
    const host = DomFixture.host(await SiteDocsFixture.renderAsync(page.link, [SiteDocsSampleFixture.route(page)]));
    // The header sets the kept mode as it opens, so the test's own comes after it.
    document.documentElement.removeAttribute("data-nol-theme-mode");
    await darkAsync();
    const shown = (): readonly string[] => DomFixture.all(host, ".nol-site-docs-page img").filter(t => getComputedStyle(t).display !== "none").map(t => String(t.getAttribute("src")));
    await SiteDocsFixture.untilAsync(() => expect(host.querySelector(".nol-site-docs-shot-dark")).not.toBeNull());
    // The picture is lazy, so the test says that it failed; without that mark it is as one that loaded.
    DomFixture.one(host, ".nol-site-docs-shot-dark").dispatchEvent(new Event("error"));
    expect(shown()).toEqual(["/screenshots/a-shot.png"]);

    DomFixture.one(host, ".nol-site-docs-shot-dark").classList.remove("nol-site-docs-shot-missing");
    expect(shown()).toEqual(["/screenshots/a-shot-dark.png"]);

    await lightAsync();
    expect(shown()).toEqual(["/screenshots/a-shot.png"]);
  });

  it.each(["/brand/drawing.svg", "/brand/picture.png", "/screenshots/drawing.svg", "/screenshots/a-shot-dark.png"])("gives %s, not a light PNG screenshot, no dark twin", async source => {
    const host = await renderAsync(`![A picture](${source})`);

    await SiteDocsFixture.untilAsync(() => expect(shots(host)).toEqual([[source, "nol-site-docs-shot nol-site-docs-shot-light"]]));
  });
});
