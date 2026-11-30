/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { SiteCardComponent, SiteCardGridComponent } from "@noldova/ui.components.angular/site/card";
import { SiteClosingComponent } from "@noldova/ui.components.angular/site/closing";
import { SiteAction, SiteHeroComponent, SiteShot } from "@noldova/ui.components.angular/site/hero";
import { SiteQuestionComponent, SiteQuestionsComponent } from "@noldova/ui.components.angular/site/questions";
import { SiteFact, SiteRepositoryComponent } from "@noldova/ui.components.angular/site/repository";
import { SiteSectionComponent } from "@noldova/ui.components.angular/site/section";
import { SiteMark, SiteStripComponent, SiteStripItemComponent } from "@noldova/ui.components.angular/site/strip";

@Component({
  selector: "nol-site-home-page",
  imports: [SiteCardComponent, SiteCardGridComponent, SiteClosingComponent, SiteHeroComponent, SiteQuestionComponent, SiteQuestionsComponent, SiteRepositoryComponent, SiteSectionComponent,
    SiteStripComponent, SiteStripItemComponent],
  template: `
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
  `
})
export class SiteHomePageComponent {
  protected readonly download: SiteAction = new SiteAction("Download", "/download", "download");
  protected readonly actions: readonly SiteAction[] = [this.download];
  protected readonly mark: SiteMark = new SiteMark("/agent-light.svg", "/agent-dark.svg", 24, 24);
  protected readonly facts: readonly SiteFact[] = [new SiteFact("code", "Apache 2.0")];
  protected readonly shot: SiteShot = new SiteShot("/light.png", "/dark.png", 1438, 1022, "The product");
}
