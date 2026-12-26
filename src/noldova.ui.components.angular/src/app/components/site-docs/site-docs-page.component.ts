/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type Signal, computed, inject, input } from "@angular/core";

import type { SiteDocsPage } from "../../models/site-docs-page.js";
import { SiteStageService } from "../../services/site-stage.service.js";
import { MarkdownViewComponent } from "../markdown-view/markdown-view.component.js";
import { MessageImageDirective } from "../message/message-image.directive.js";
import { SiteDocsLinksDirective } from "./site-docs-links.directive.js";

@Component({
  selector: "nol-site-docs-page",
  imports: [SiteDocsLinksDirective, MarkdownViewComponent, MessageImageDirective],
  templateUrl: "./site-docs-page.component.html",
  host: {
    "class": "nol-site-docs-article"
  }
})
export class SiteDocsPageComponent {
  private static readonly SHOTS: string = "/screenshots/";
  private static readonly SHOT: RegExp = /\.png$/u;
  private static readonly DARK_SHOT: string = "-dark.png";
  private static readonly MISSING: string = "nol-site-docs-shot-missing";
  private static readonly LINK: RegExp = /\]\((https:\/\/[^)\s]+)\)/gu;

  private readonly stage: SiteStageService = inject(SiteStageService);

  public readonly page = input.required<SiteDocsPage>();
  public readonly siteHref = input.required<string>();

  protected readonly text: Signal<string> = computed(() => this.page().text.replace(SiteDocsPageComponent.LINK, (link: string, href: string) =>
    href.startsWith(this.siteHref()) ? link : `](${this.stage.address(href)})`));

  protected darkSource(source: string): string | null {
    if (!source.startsWith(SiteDocsPageComponent.SHOTS) || !SiteDocsPageComponent.SHOT.test(source) || source.endsWith(SiteDocsPageComponent.DARK_SHOT))
      return null;
    return source.replace(SiteDocsPageComponent.SHOT, SiteDocsPageComponent.DARK_SHOT);
  }

  protected hide(image: HTMLImageElement): void {
    image.classList.add(SiteDocsPageComponent.MISSING);
  }
}
