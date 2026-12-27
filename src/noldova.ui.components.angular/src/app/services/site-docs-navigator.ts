/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT, Injectable, type Signal, type WritableSignal, computed, inject, signal } from "@angular/core";
import { NavigationEnd, Router, type UrlTree } from "@angular/router";

import "@noldova/context.core";

// Opens a page of a documentation site as the reader's own choice: at the section its address names, also when that address is open already, or at the
// page's top. The browser's back and forward go around it, and keep the place they restore.
@Injectable({ providedIn: "root" })
export class SiteDocsNavigator {
  private readonly router: Router = inject(Router);
  private readonly window: Window | null = inject(DOCUMENT).defaultView;
  private readonly shownLink: WritableSignal<string> = signal(this.router.navigated ? this.linkOf(this.router.url) : String.empty);

  // The shown page's address without its section, empty before the first page.
  public readonly pageLink: Signal<string> = this.shownLink.asReadonly();

  // The same without its query, as a page of the menu names itself.
  public readonly pagePath: Signal<string> = computed(() => this.pathOf(this.shownLink()));

  public constructor() {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd)
        this.shownLink.set(this.linkOf(event.urlAfterRedirects));
    });
  }

  public treeOf(link: string, fragment: string | null = null): UrlTree {
    const tree = this.router.parseUrl(link);
    if (!Object.isNull(fragment))
      tree.fragment = fragment;
    return tree;
  }

  public async openAsync(tree: UrlTree): Promise<void> {
    const isOpened = await this.router.navigateByUrl(tree, { onSameUrlNavigation: "reload" });
    if (isOpened && Object.isNull(tree.fragment))
      this.window?.scrollTo(0, 0);
  }

  private pathOf(link: string): string {
    const tree = this.router.parseUrl(link);
    tree.queryParams = {};
    return this.router.serializeUrl(tree);
  }

  private linkOf(url: string): string {
    const tree = this.router.parseUrl(url);
    tree.fragment = null;
    return this.router.serializeUrl(tree);
  }
}
