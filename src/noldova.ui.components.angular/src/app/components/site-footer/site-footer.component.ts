/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { NgTemplateOutlet } from "@angular/common";
import { Component, inject, input } from "@angular/core";

import { SiteWordmarkSize } from "../../enums/site-wordmark-size.js";

import type { SiteLinkGroup } from "../../models/site-link-group.js";
import { SiteStageService } from "../../services/site-stage.service.js";
import { SiteLockupComponent } from "../site-lockup/site-lockup.component.js";
import { SiteLockupResources } from "../site-lockup/site-lockup.resources.js";
import { SiteFooterLogoResources } from "./site-footer-logo.resources.js";
import { SiteFooterResources } from "./site-footer.resources.js";

@Component({
  selector: "nol-site-footer",
  templateUrl: "./site-footer.component.html",
  styleUrl: "./site-footer.component.css",
  imports: [NgTemplateOutlet, SiteLockupComponent],
  host: {
    "class": "nol-site-footer",
    "role": "contentinfo",
    "[class.nol-site-footer-wide]": "wide()"
  }
})
export class SiteFooterComponent {
  public readonly wordmark = input.required<string>();
  public readonly wordmarkDark = input<string | null>(null);
  public readonly wordmarkRatio = input<number>(SiteLockupResources.wordmarkRatio);
  public readonly name = input<string | null>(null);
  public readonly homeHref = input<string>(SiteLockupResources.homeHref);
  public readonly homeLabel = input<string | null>(null);
  public readonly icon = input<string | null>(null);
  public readonly iconDark = input<string | null>(null);
  public readonly iconRatio = input<number>(1);
  public readonly wordmarkSize = input<SiteWordmarkSize>(SiteWordmarkSize.Small);
  public readonly line = input<string | null>(null);
  public readonly groups = input<readonly SiteLinkGroup[]>([]);
  public readonly notice = input<string | null>(null);
  public readonly finePrint = input<string | null>(null);
  public readonly wide = input<boolean>(false);

  protected readonly partResources: typeof SiteFooterResources = SiteFooterResources;
  protected readonly logoResources: typeof SiteFooterLogoResources = SiteFooterLogoResources;
  protected readonly year: number = new Date().getFullYear();
  protected readonly ownerHref: string = inject(SiteStageService).address(SiteFooterResources.ownerHref);

  protected maskOf(icon: string): string {
    return SiteLockupResources.formatMask(icon);
  }
}
