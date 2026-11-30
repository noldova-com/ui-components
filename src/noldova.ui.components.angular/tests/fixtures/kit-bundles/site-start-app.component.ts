/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { SiteAction, SiteCardComponent, SiteCardGridComponent, SiteClosingComponent, SiteFooterComponent, SiteHeaderComponent, SiteHeroComponent, SiteLink, SiteLinkGroup, SiteSearchDirective,
  SiteSectionComponent, SiteShot, SiteSocialLink, TextFieldBoxComponent, TextFieldComponent } from "@noldova/ui.components.angular/site";

@Component({
  selector: "nol-site-start-app",
  imports: [SiteCardComponent, SiteCardGridComponent, SiteClosingComponent, SiteHeaderComponent, SiteHeroComponent, SiteFooterComponent, SiteSearchDirective, SiteSectionComponent,
    TextFieldBoxComponent, TextFieldComponent],
  template: `
    <nol-site-header wordmark="/wordmark.svg" [links]="links" [social]="social">
      <input nolSiteSearch nol-text-field [quiet]="true" type="search" aria-label="Search" />
    </nol-site-header>
    <main id="main" tabindex="-1">
      <nol-text-field-box icon="search"><input nol-text-field [large]="true" type="search" aria-label="Search the docs" /></nol-text-field-box>
      <nol-site-hero eyebrow="Start" title="A product," accent="for a team." [actions]="actions" [shot]="shot">Content</nol-site-hero>
      <nol-site-section title="Features" headingId="features">
        <nol-site-card-grid><nol-site-card icon="forum" index="01" title="One chat" text="Content" /></nol-site-card-grid>
      </nol-site-section>
      <nol-site-closing title="Ready" headingId="closing" [action]="download">Made by a team</nol-site-closing>
    </main>
    <nol-site-footer wordmark="/wordmark.svg" [groups]="groups" />
  `
})
export class SiteStartAppComponent {
  protected readonly links: readonly SiteLink[] = [new SiteLink("Docs", "/docs")];
  protected readonly social: readonly SiteSocialLink[] = [new SiteSocialLink("GitHub", "https://github.com/noldova-com", "code")];
  protected readonly groups: readonly SiteLinkGroup[] = [new SiteLinkGroup("Product", [new SiteLink("Download", "/download")])];
  protected readonly download: SiteAction = new SiteAction("Download", "/download", "download");
  protected readonly actions: readonly SiteAction[] = [this.download];
  protected readonly shot: SiteShot = new SiteShot("/light.png", "/dark.png", 1438, 1022, "The product");
}
