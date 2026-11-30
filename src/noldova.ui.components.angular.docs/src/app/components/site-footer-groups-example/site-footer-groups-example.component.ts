/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { SiteFooterComponent, SiteLink, SiteLinkGroup } from "@noldova/ui.components.angular/site";

@Component({
  selector: "nol-docs-site-footer-groups-example",
  imports: [SiteFooterComponent],
  templateUrl: "./site-footer-groups-example.component.html"
})
export class SiteFooterGroupsExampleComponent {
  protected readonly groups: readonly SiteLinkGroup[] = [
    new SiteLinkGroup("Docs", [new SiteLink("Components", "#components", true), new SiteLink("Tokens", "#tokens"), new SiteLink("Releases", "#releases")]),
    new SiteLinkGroup("Follow", [new SiteLink("GitHub", "https://github.com/noldova-com/ui-components", false, "/brand/github.svg", true)])
  ];
}
