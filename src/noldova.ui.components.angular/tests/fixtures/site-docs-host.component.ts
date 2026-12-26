/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, ViewEncapsulation } from "@angular/core";
import { RouterOutlet } from "@angular/router";

import { SiteDocsComponent } from "../../src/app/components/site-docs/site-docs.component";
import { SiteFooterComponent } from "../../src/app/components/site-footer/site-footer.component";
import { SiteHeaderComponent } from "../../src/app/components/site-header/site-header.component";
import type { SiteDocsGroup } from "../../src/app/models/site-docs-group";
import { SiteLink } from "../../src/app/models/site-link";
import { SiteLinkGroup } from "../../src/app/models/site-link-group";
import { SiteDocsSampleFixture } from "./site-docs-sample.fixture";

const wordmark = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 3'%3E%3Crect width='20' height='3'/%3E%3C/svg%3E";

@Component({
  selector: "test-site-docs",
  imports: [RouterOutlet, SiteDocsComponent, SiteFooterComponent, SiteHeaderComponent],
  template: `
    <nol-site-docs [groups]="groups" contentId="docs-main">
      <nol-site-header [wordmark]="wordmark" name="Example" [links]="links" downloadHref="https://example.com/download" contentId="docs-main" [translucent]="false" />
      <router-outlet />
      <nol-site-footer [wordmark]="wordmark" name="Example" [groups]="footerGroups" />
    </nol-site-docs>
  `,
  styleUrls: ["../../src/styles/theme.css", "../../src/styles/site-docs.css"],
  encapsulation: ViewEncapsulation.None
})
export class SiteDocsHostComponent {
  protected readonly wordmark: string = wordmark;
  protected readonly groups: readonly SiteDocsGroup[] = SiteDocsSampleFixture.GROUPS;
  protected readonly links: readonly SiteLink[] = [new SiteLink("Website", "https://example.com/")];
  protected readonly footerGroups: readonly SiteLinkGroup[] = [
    new SiteLinkGroup("Product", [new SiteLink("Download", "/download"), new SiteLink("Changelog", "/changelog"), new SiteLink("Privacy", "/privacy/")])
  ];
}
