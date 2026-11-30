/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { SiteAction, SiteCardComponent, SiteCardGridComponent, SiteClosingComponent, SiteFact, SiteFooterComponent, SiteHeaderComponent, SiteHeroComponent, SiteLink, SiteLinkGroup, SiteMark,
  SiteQuestionComponent, SiteQuestionsComponent, SiteRepositoryComponent, SiteSearchDirective, SiteSectionComponent, SiteShot, SiteSocialLink, SiteStripComponent, SiteStripItemComponent,
  TextFieldBoxComponent, TextFieldComponent } from "@noldova/ui.components.angular/site";

@Component({
  selector: "nol-site-start-app",
  imports: [SiteCardComponent, SiteCardGridComponent, SiteClosingComponent, SiteHeaderComponent, SiteHeroComponent, SiteFooterComponent, SiteQuestionComponent, SiteQuestionsComponent,
    SiteRepositoryComponent, SiteSearchDirective, SiteSectionComponent, SiteStripComponent, SiteStripItemComponent, TextFieldBoxComponent, TextFieldComponent],
  template: `
    <nol-site-header wordmark="/wordmark.svg" [links]="links" [social]="social">
      <input nolSiteSearch nol-text-field [quiet]="true" type="search" aria-label="Search" />
    </nol-site-header>
    <main id="main" tabindex="-1">
      <nol-text-field-box icon="search"><input nol-text-field [large]="true" type="search" aria-label="Search the docs" /></nol-text-field-box>
      <nol-site-hero eyebrow="Start" title="A product," accent="for a team." [actions]="actions" [shot]="shot">Content</nol-site-hero>
      <nol-site-strip title="Works with" headingId="strip" note="Names belong to their owners.">
        <nol-site-strip-item name="Git" mask="/git.svg" /><nol-site-strip-item name="Agent" [mark]="mark" />
      </nol-site-strip>
      <nol-site-section title="Features" headingId="features">
        <nol-site-card-grid><nol-site-card icon="forum" index="01" title="One chat" text="Content" /></nol-site-card-grid>
      </nol-site-section>
      <nol-site-repository title="Open source" headingId="open" name="noldova-com/product" heading="Read the code" [facts]="facts" />
      <nol-site-questions title="Questions" headingId="questions">
        <nol-site-question question="Is it free?">Yes.</nol-site-question>
      </nol-site-questions>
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
  protected readonly mark: SiteMark = new SiteMark("/agent-light.svg", "/agent-dark.svg", 24, 24);
  protected readonly facts: readonly SiteFact[] = [new SiteFact("code", "Apache 2.0")];
  protected readonly shot: SiteShot = new SiteShot("/light.png", "/dark.png", 1438, 1022, "The product");
}
