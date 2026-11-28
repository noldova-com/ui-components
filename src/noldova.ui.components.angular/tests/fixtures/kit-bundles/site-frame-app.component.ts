/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, inject } from "@angular/core";
import { SiteFooterComponent, SiteLinkGroup } from "@noldova/ui.components.angular/site/footer";
import { SiteHeaderComponent, SiteLink, SiteSocialLink } from "@noldova/ui.components.angular/site/header";
import { SiteStageService } from "@noldova/ui.components.angular/site/stage";

@Component({
  selector: "nol-site-frame-app",
  imports: [SiteHeaderComponent, SiteFooterComponent],
  template: `
    <nol-site-header wordmark="/wordmark.svg" [links]="links" [social]="social" />
    <main id="main" tabindex="-1"></main>
    <nol-site-footer wordmark="/wordmark.svg" [groups]="groups" />
  `
})
export class SiteFrameAppComponent {
  private readonly stage: SiteStageService = inject(SiteStageService);
  protected readonly links: readonly SiteLink[] = [this.stage.link(new SiteLink("Docs", "https://example.noldova.dev"))];
  protected readonly social: readonly SiteSocialLink[] = [new SiteSocialLink("GitHub", "https://github.com/noldova-com", "code")];
  protected readonly groups: readonly SiteLinkGroup[] = [new SiteLinkGroup("Product", [new SiteLink("Download", "/download")])];
}
