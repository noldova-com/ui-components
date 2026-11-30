/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { SiteMark, SiteStripComponent, SiteStripItemComponent } from "@noldova/ui.components.angular/site";

@Component({
  selector: "nol-docs-site-strip-item-marks-example",
  imports: [SiteStripComponent, SiteStripItemComponent],
  templateUrl: "./site-strip-item-marks-example.component.html"
})
export class SiteStripItemMarksExampleComponent {
  protected readonly mark: SiteMark = new SiteMark("/favicon.svg", "/favicon.svg", 32, 32);
}
