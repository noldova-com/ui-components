/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { SiteCardComponent, SiteCardGridComponent } from "@noldova/ui.components.angular/site";

@Component({
  selector: "nol-docs-site-card-features-example",
  imports: [SiteCardComponent, SiteCardGridComponent],
  templateUrl: "./site-card-features-example.component.html"
})
export class SiteCardFeaturesExampleComponent {
}
