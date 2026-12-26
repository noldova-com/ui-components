/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import * as site from "@noldova/ui.components.angular/site";
import * as card from "@noldova/ui.components.angular/site/card";
import * as closing from "@noldova/ui.components.angular/site/closing";
import * as docs from "@noldova/ui.components.angular/site/docs";
import * as footer from "@noldova/ui.components.angular/site/footer";
import * as header from "@noldova/ui.components.angular/site/header";
import * as hero from "@noldova/ui.components.angular/site/hero";
import * as questions from "@noldova/ui.components.angular/site/questions";
import * as repository from "@noldova/ui.components.angular/site/repository";
import * as section from "@noldova/ui.components.angular/site/section";
import * as stage from "@noldova/ui.components.angular/site/stage";
import * as strip from "@noldova/ui.components.angular/site/strip";

import { SiteDocsPageComponent } from "../../src/app/components/site-docs/site-docs-page.component";
import { SiteDocsComponent } from "../../src/app/components/site-docs/site-docs.component";
import { SiteDocsGroup } from "../../src/app/models/site-docs-group";
import { SiteDocsPage } from "../../src/app/models/site-docs-page";

describe("the kit's site part entries", () => {
  it("publish each part with the models its inputs take, and the stage service with the stage and link it uses, the same classes as the site entry", () => {
    expect({ card: { ...card }, closing: { ...closing }, footer: { ...footer }, header: { ...header }, hero: { ...hero }, questions: { ...questions }, repository: { ...repository }, section: { ...section },
      stage: { ...stage }, strip: { ...strip } }).toEqual({
      card: { SiteCardComponent: site.SiteCardComponent, SiteCardGridComponent: site.SiteCardGridComponent },
      closing: { SiteAction: site.SiteAction, SiteClosingComponent: site.SiteClosingComponent },
      footer: { SiteFooterComponent: site.SiteFooterComponent, SiteLink: site.SiteLink, SiteLinkGroup: site.SiteLinkGroup, SiteWordmarkSize: site.SiteWordmarkSize },
      header: { SiteHeaderComponent: site.SiteHeaderComponent, SiteLink: site.SiteLink, SiteSearchDirective: site.SiteSearchDirective, SiteSocialLink: site.SiteSocialLink, SiteWordmarkSize: site.SiteWordmarkSize },
      hero: { SiteAction: site.SiteAction, SiteHeroComponent: site.SiteHeroComponent, SiteShot: site.SiteShot },
      questions: { SiteAction: site.SiteAction, SiteQuestionComponent: site.SiteQuestionComponent, SiteQuestionsComponent: site.SiteQuestionsComponent },
      repository: { SiteAction: site.SiteAction, SiteFact: site.SiteFact, SiteRepositoryComponent: site.SiteRepositoryComponent },
      section: { SiteSectionComponent: site.SiteSectionComponent, SiteShot: site.SiteShot },
      stage: { SiteLink: site.SiteLink, SiteStage: site.SiteStage, SiteStageService: site.SiteStageService },
      strip: { SiteMark: site.SiteMark, SiteStripComponent: site.SiteStripComponent, SiteStripItemComponent: site.SiteStripItemComponent }
    });
  });

  it("publish a documentation site's shell and page with their models from the docs entry alone, which needs the router", () => {
    expect({ ...docs }).toEqual({ SiteDocsComponent, SiteDocsGroup, SiteDocsPage, SiteDocsPageComponent });
    expect(Object.keys(site).filter(t => t.startsWith("SiteDocs"))).toEqual([]);
  });
});
