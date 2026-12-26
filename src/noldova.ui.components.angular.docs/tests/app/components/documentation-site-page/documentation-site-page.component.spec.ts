/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TestBed } from "@angular/core/testing";
import { Router, provideRouter, withComponentInputBinding } from "@angular/router";
import { exampleFiles } from "@docs-generated/examples/site-docs-site-example.js";
import { provideMarkdown } from "@noldova/ui.components.angular/markdown";

import { routes } from "../../../../src/app/app.routes.js";
import { DocsShellComponent } from "../../../../src/app/components/docs-shell/docs-shell.component.js";
import { DocumentationSitePageResources } from "../../../../src/app/components/documentation-site-page/documentation-site-page.resources.js";
import { DocsFixture } from "../../../fixtures/docs.fixture.js";

describe("DocumentationSitePageComponent", () => {
  const renderAsync = async (): Promise<HTMLElement> => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes, withComponentInputBinding()), provideMarkdown()] });
    const fixture = TestBed.createComponent(DocsShellComponent);
    await TestBed.inject(Router).navigateByUrl("/documentation-site");
    await fixture.whenStable();
    return DocsFixture.host(fixture);
  };

  const texts = (host: HTMLElement, selector: string): readonly string[] => DocsFixture.all(host, selector).map(t => t.textContent?.trim() ?? "");

  afterEach(() => DocsFixture.resetAsync());

  it("shows the set-up, the example site's code, each component's API, the keys and the specification", async () => {
    const host = await renderAsync();
    expect(texts(host, "main h1")).toEqual(["Documentation site"]);
    expect(texts(host, "main .nol-docs-section-title"))
      .toEqual(["Set up", "Examples", "SiteDocsComponent", "SiteDocsPageComponent", "Accessibility", "Specification"]);
    expect(texts(host, "main [aria-labelledby=nol-docs-setup] nol-markdown-view code")).toEqual(["@angular/router", "styles/site.css", "styles/site-docs.css"]);
    expect(exampleFiles.map(t => t.name).toSorted()).toEqual(["site-docs-site-example.component.html", "site-docs-site-example.component.ts"]);
    expect(texts(host, ".nol-docs-example-code code")).toEqual(exampleFiles.map(t => t.code.trim()));
    expect(DocsFixture.all(host, "nol-docs-api-table")).toHaveLength(2);
    expect(texts(host, "main kbd")).toEqual(DocumentationSitePageResources.keys.map(t => t.key));
    for (const role of DocumentationSitePageResources.roles)
      expect(texts(host, "main .nol-docs-text")).toContain(role);
  });
});
