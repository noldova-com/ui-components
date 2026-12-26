/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { type Routes, RouterOutlet } from "@angular/router";
import { SiteDocsComponent, SiteDocsGroup, SiteDocsPage, SiteDocsPageComponent } from "@noldova/ui.components.angular/site/docs";
import { SiteFooterComponent, SiteLinkGroup } from "@noldova/ui.components.angular/site/footer";
import { SiteHeaderComponent, SiteLink } from "@noldova/ui.components.angular/site/header";

@Component({
  selector: "nol-docs-site-docs-site-example",
  imports: [RouterOutlet, SiteDocsComponent, SiteFooterComponent, SiteHeaderComponent],
  templateUrl: "./site-docs-site-example.component.html"
})
export class SiteDocsSiteExampleComponent {
  public static readonly groups: readonly SiteDocsGroup[] = [
    new SiteDocsGroup("Start", [
      new SiteDocsPage("Example", "", "Start with [Install](https://docs.example.com/install)."),
      new SiteDocsPage("Install", "install", "## Windows\n\nRun the installer.\n\n## Linux\n\nOpen the package.")
    ]),
    new SiteDocsGroup("Reference", [new SiteDocsPage("Settings", "settings", "## Look\n\nChoose light, dark or the system's mode.")])
  ];
  public static readonly routes: Routes = SiteDocsSiteExampleComponent.groups.flatMap(t => t.pages)
    .map(t => ({ path: t.path, component: SiteDocsPageComponent, title: t.title, data: { page: t, siteHref: "https://docs.example.com/" } }));

  protected readonly groups: readonly SiteDocsGroup[] = SiteDocsSiteExampleComponent.groups;
  protected readonly links: readonly SiteLink[] = [new SiteLink("Website", "https://example.com/")];
  protected readonly footerGroups: readonly SiteLinkGroup[] = [new SiteLinkGroup("Product", [new SiteLink("Settings", "/settings")])];
}
