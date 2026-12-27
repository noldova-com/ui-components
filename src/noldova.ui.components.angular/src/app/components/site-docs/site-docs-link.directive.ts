/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Location } from "@angular/common";
import { Directive, type Signal, computed, inject, input, output } from "@angular/core";
import { Router, type UrlTree } from "@angular/router";

import { SiteDocsNavigator } from "../../services/site-docs-navigator.js";

// A link to a page of the site, or to a section of one. A plain click opens it here; one with a modifier is the browser's, which opens it elsewhere and
// leaves this page as it is.
@Directive({
  selector: "a[nolSiteDocsLink]",
  host: {
    "[attr.href]": "href()",
    "(click)": "open($event)"
  }
})
export class SiteDocsLinkDirective {
  private static readonly PRIMARY_BUTTON: number = 0;

  private readonly navigator: SiteDocsNavigator = inject(SiteDocsNavigator);
  private readonly router: Router = inject(Router);
  private readonly location: Location = inject(Location);

  public readonly link = input.required<string>({ alias: "nolSiteDocsLink" });
  public readonly section = input<string | null>(null);
  public readonly followed = output();

  private readonly tree: Signal<UrlTree> = computed(() => this.navigator.treeOf(this.link(), this.section()));
  protected readonly href: Signal<string> = computed(() => this.location.prepareExternalUrl(this.router.serializeUrl(this.tree())));

  public static isPlain(event: MouseEvent): boolean {
    return event.button === SiteDocsLinkDirective.PRIMARY_BUTTON && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
  }

  protected open(event: MouseEvent): void {
    if (!SiteDocsLinkDirective.isPlain(event))
      return;
    event.preventDefault();
    this.followed.emit();
    void this.navigator.openAsync(this.tree());
  }
}
