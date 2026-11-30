/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { SiteAction, SiteFact, SiteRepositoryComponent } from "@noldova/ui.components.angular/site";

@Component({
  selector: "nol-docs-site-repository-card-example",
  imports: [SiteRepositoryComponent],
  templateUrl: "./site-repository-card-example.component.html"
})
export class SiteRepositoryCardExampleComponent {
  protected readonly link: SiteAction = new SiteAction("View the source", "https://github.com/noldova-com/ui-components", "arrow_outward");
  protected readonly facts: readonly SiteFact[] = [new SiteFact("code", "Apache 2.0"), new SiteFact("desktop_windows", "Windows, macOS and Linux"), new SiteFact("forum", "Issues welcome")];
}
