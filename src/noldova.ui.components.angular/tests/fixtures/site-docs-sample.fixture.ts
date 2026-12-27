/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { Route } from "@angular/router";

import { SiteDocsPageComponent } from "../../src/app/components/site-docs/site-docs-page.component";
import { SiteDocsGroup } from "../../src/app/models/site-docs-group";
import { SiteDocsPage } from "../../src/app/models/site-docs-page";
import { SiteDocsSection } from "./site-docs-section";

// A documentation site's pages: one long enough to scroll, with sections of both levels, among the short ones a menu taller than a small window needs.
export class SiteDocsSampleFixture {
  public static readonly SITE: string = "https://docs.example.com/";
  public static readonly HOME: string = "Example";
  public static readonly LINK: string = "/sample";
  public static readonly TITLE: string = "Sample page";
  public static readonly SECTIONS: readonly SiteDocsSection[] = [
    new SiteDocsSection("Before you start", 0), new SiteDocsSection("What you need", 1), new SiteDocsSection("Sign in", 1),
    new SiteDocsSection("Your first chat", 0), new SiteDocsSection("Add a teammate", 1), new SiteDocsSection("Next steps", 0)
  ];
  public static readonly PARAGRAPH: string = "A teammate reads the chat, works in the project's folders and asks before it changes anything outside them, so every step it takes is one you can follow.";
  public static readonly SECTION_LINK: string = "the first chat";
  public static readonly TEXT: string = SiteDocsSampleFixture.SECTIONS
    .map(t => [`${"#".repeat(t.depth + 2)} ${t.title}`, ...Array<string>(10).fill(SiteDocsSampleFixture.PARAGRAPH)].join("\n\n")).join("\n\n");
  public static readonly INSTALL_TEXT: string = `Install it from its page.\n\n## Windows\n\nRun the installer.\n\n## Checking a download\n\nEvery file on a release has a \`.sha256\` file beside it.`;
  public static readonly LONG: string = "Field notes";
  public static readonly LONG_LINK: string = "/field-notes";
  // A second long page, with a heading named as the page's own anchor, one the page repeats, also in a quote and lists, and one that is code.
  public static readonly LONG_TEXT: string = [
    "## Docs main\n\nA heron.", "> ## Usage\n>\n> A curlew.", "- ## Usage\n\n  A plover.", "1. ### Usage\n\n   A whimbrel.\n\nA dotterel.",
    "## Usage\n\nA bittern.", "## Usage\n\nA godwit.", "## `__init__`\n\nA dunlin."
  ].map(t => [t, ...Array<string>(10).fill(SiteDocsSampleFixture.PARAGRAPH)].join("\n\n")).join("\n\n");
  public static readonly GROUPS: readonly SiteDocsGroup[] = [
    new SiteDocsGroup("Start", [
      new SiteDocsPage(SiteDocsSampleFixture.HOME, "", `See [Install](${SiteDocsSampleFixture.SITE}install).`),
      new SiteDocsPage("Getting started", "getting-started", "Open the app and add a provider."),
      new SiteDocsPage("Install", "install", SiteDocsSampleFixture.INSTALL_TEXT),
      new SiteDocsPage(SiteDocsSampleFixture.TITLE, "sample", `See [${SiteDocsSampleFixture.SECTION_LINK}](${SiteDocsSampleFixture.SITE}sample#your-first-chat).\n\n${SiteDocsSampleFixture.TEXT}`)
    ]),
    new SiteDocsGroup("Providers", [
      new SiteDocsPage("Providers and sign-in", "providers", "Sign in to each provider once."),
      new SiteDocsPage("What each provider can do", "provider-features", "## Tools\n\nEach tool, by provider."),
      new SiteDocsPage("ACP agents", "acp-agents", "Any agent that speaks the protocol.")
    ]),
    new SiteDocsGroup("Reference", [
      new SiteDocsPage("Settings", "settings", "Every setting."),
      new SiteDocsPage("Keyboard shortcuts", "shortcuts", "Every shortcut."),
      new SiteDocsPage("Command line", "command-line", "Every command."),
      new SiteDocsPage("Privacy", "privacy", "What leaves the computer."),
      new SiteDocsPage("Changelog", "changelog", "## 1.0\n\nThe first version."),
      new SiteDocsPage(SiteDocsSampleFixture.LONG, "field-notes", SiteDocsSampleFixture.LONG_TEXT)
    ])
  ];
  public static readonly PAGES: readonly SiteDocsPage[] = SiteDocsSampleFixture.GROUPS.flatMap(t => t.pages);
  public static readonly ROUTES: readonly Route[] = SiteDocsSampleFixture.PAGES.map(t => SiteDocsSampleFixture.route(t));

  public static route(page: SiteDocsPage): Route {
    return { path: page.path, component: SiteDocsPageComponent, data: { page, siteHref: SiteDocsSampleFixture.SITE } };
  }

  public static titles(): readonly string[] {
    return SiteDocsSampleFixture.SECTIONS.map(t => t.title);
  }

  public static depths(): readonly number[] {
    return SiteDocsSampleFixture.SECTIONS.map(t => t.depth);
  }
}
