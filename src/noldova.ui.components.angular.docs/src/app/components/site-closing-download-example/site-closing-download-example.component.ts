/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { SiteAction, SiteClosingComponent } from "@noldova/ui.components.angular/site";

@Component({
  selector: "nol-docs-site-closing-download-example",
  imports: [SiteClosingComponent],
  templateUrl: "./site-closing-download-example.component.html"
})
export class SiteClosingDownloadExampleComponent {
  protected readonly action: SiteAction = new SiteAction("Download", "#download", "download");
  protected readonly link: SiteAction = new SiteAction("Read the guide", "#start", "arrow_forward");
}
