/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT, Location } from "@angular/common";
import { Directive, inject, input } from "@angular/core";
import { Router } from "@angular/router";

import "@noldova/context.core";

import { LinkGesture } from "../../enums/link-gesture.js";
import type { LinkOpenEvent } from "../../models/link-open-event.js";
import { SiteDocsNavigator } from "../../services/site-docs-navigator.js";
import { MarkdownViewComponent } from "../markdown-view/markdown-view.component.js";

@Directive({
  selector: "nol-markdown-view[nolSiteDocsLinks]"
})
export class SiteDocsLinksDirective {
  private static readonly NEW_TAB: string = "_blank";
  private static readonly NO_OPENER: string = "noopener";
  private static readonly SITE_PAGE: RegExp = /^([a-z0-9-]*)\/?(?:#(.+))?$/u;

  private readonly router: Router = inject(Router);
  private readonly navigator: SiteDocsNavigator = inject(SiteDocsNavigator);
  private readonly location: Location = inject(Location);
  private readonly window: Window | null = inject(DOCUMENT).defaultView;

  // The site's own address, whose pages the router opens; every other address opens in a new tab.
  public readonly siteHref = input.required<string>({ alias: "nolSiteDocsLinks" });

  public constructor() {
    inject(MarkdownViewComponent).linkOpen.subscribe(link => this.open(link));
  }

  private open(link: LinkOpenEvent): void {
    const page = this.pageOf(link.url);
    if (!Object.isNull(page) && link.gesture === LinkGesture.Plain) {
      void this.navigator.openAsync(this.navigator.treeOf(page));
      return;
    }
    this.window?.open(Object.isNull(page) ? link.url : this.location.prepareExternalUrl(page), SiteDocsLinksDirective.NEW_TAB, SiteDocsLinksDirective.NO_OPENER);
  }

  private pageOf(url: string): string | null {
    if (!url.startsWith(this.siteHref()))
      return null;
    const match = SiteDocsLinksDirective.SITE_PAGE.exec(url.slice(this.siteHref().length));
    if (Object.isNull(match))
      return null;
    const [, path, anchor] = match;
    if (!this.router.config.some(t => t.path === path))
      return null;
    return Object.isUndefined(anchor) ? `/${path}` : `/${path}#${anchor}`;
  }
}
