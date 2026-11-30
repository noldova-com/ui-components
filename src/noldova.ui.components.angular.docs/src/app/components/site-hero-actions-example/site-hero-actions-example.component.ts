/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { ButtonVariant } from "@noldova/ui.components.angular";
import { SiteAction, SiteHeroComponent } from "@noldova/ui.components.angular/site";

@Component({
  selector: "nol-docs-site-hero-actions-example",
  imports: [SiteHeroComponent],
  templateUrl: "./site-hero-actions-example.component.html"
})
export class SiteHeroActionsExampleComponent {
  protected readonly actions: readonly SiteAction[] = [
    new SiteAction("Get started", "#start", "arrow_forward", ButtonVariant.Primary),
    new SiteAction("Download", "#download", "download", ButtonVariant.Secondary)
  ];
}
