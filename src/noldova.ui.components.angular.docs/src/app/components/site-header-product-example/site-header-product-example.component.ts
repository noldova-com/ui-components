/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { SiteHeaderComponent, SiteLink, SiteSocialLink } from "@noldova/ui.components.angular/site";

@Component({
  selector: "nol-docs-site-header-product-example",
  imports: [SiteHeaderComponent],
  templateUrl: "./site-header-product-example.component.html"
})
export class SiteHeaderProductExampleComponent {
  protected readonly links: readonly SiteLink[] = [new SiteLink("Components", "#components", true), new SiteLink("Tokens", "#tokens"), new SiteLink("Releases", "#releases")];
  protected readonly social: readonly SiteSocialLink[] = [new SiteSocialLink("GitHub", "https://github.com/noldova-com/ui-components", "/brand/github.svg")];
}
