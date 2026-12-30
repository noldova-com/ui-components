/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, DOCUMENT, DestroyRef, ElementRef, Injector, type Signal, type WritableSignal, afterNextRender, contentChild, effect, inject, input, signal, viewChild } from "@angular/core";
import { NavigationEnd, Router } from "@angular/router";

import "@noldova/context.core";

import { DomType } from "../../models/dom-type.js";
import type { SiteDocsGroup } from "../../models/site-docs-group.js";
import { SiteDocsNavigator } from "../../services/site-docs-navigator.js";
import { SectionHeaderComponent } from "../section-header/section-header.component.js";
import { SiteHeaderComponent } from "../site-header/site-header.component.js";
import { SiteDocsLinkDirective } from "./site-docs-link.directive.js";
import { SiteDocsOutlineComponent } from "./site-docs-outline.component.js";
import { SiteDocsPagesBarComponent } from "./site-docs-pages-bar.component.js";
import { SiteDocsScrollContainDirective } from "./site-docs-scroll-contain.directive.js";
import { SiteDocsSearchComponent } from "./site-docs-search.component.js";
import { SiteDocsResources } from "./site-docs.resources.js";

@Component({
  selector: "nol-site-docs",
  host: {
    "class": "nol-site-docs",
    "(click)": "followLink($event)"
  },
  imports: [SectionHeaderComponent, SiteDocsLinkDirective, SiteDocsOutlineComponent, SiteDocsPagesBarComponent, SiteDocsScrollContainDirective, SiteDocsSearchComponent],
  templateUrl: "./site-docs.component.html",
  styleUrl: "./site-docs.component.css"
})
export class SiteDocsComponent {
  private static readonly PAGE_HEADING: string = "main h1";
  private static readonly FOCUS_TARGET_INDEX: number = -1;
  private static readonly HEADER_HEIGHT: string = "--nol-site-docs-header-height";
  private static readonly PIXELS: string = "px";
  private static readonly LINK: string = "nol-site-header a, nol-site-footer a";
  private static readonly ROOT: string = "/";

  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document: Document = inject(DOCUMENT);
  private readonly injector: Injector = inject(Injector);
  private readonly router: Router = inject(Router);
  private readonly navigator: SiteDocsNavigator = inject(SiteDocsNavigator);
  private readonly pagesBarButton: Signal<SiteDocsPagesBarComponent> = viewChild.required(SiteDocsPagesBarComponent);
  private readonly header: Signal<SiteHeaderComponent> = contentChild.required(SiteHeaderComponent);
  private readonly headerElement: Signal<ElementRef<HTMLElement>> = contentChild.required(SiteHeaderComponent, { read: ElementRef });
  private readonly pagesBar: Signal<ElementRef<HTMLElement>> = viewChild.required("pagesBar", { read: ElementRef });
  private isHeadingToFocus: boolean = false;

  protected readonly partResources: typeof SiteDocsResources = SiteDocsResources;
  protected readonly shownPath: Signal<string> = this.navigator.pagePath;
  protected readonly isMenuOpen: WritableSignal<boolean> = signal(false);

  public readonly groups = input.required<readonly SiteDocsGroup[]>();
  public readonly contentId = input.required<string>();

  public constructor() {
    const navigations = this.router.events.subscribe(event => {
      if (this.isHeadingToFocus && event instanceof NavigationEnd) {
        this.isHeadingToFocus = false;
        this.focusHeadingAfterRender();
      }
    });
    effect(() => {
      if (this.header().menuOpen())
        this.isMenuOpen.set(false);
    });
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => navigations.unsubscribe());
    const root = this.host.ownerDocument.documentElement;
    const heightOf = (part: Signal<ElementRef<HTMLElement>>): number => part().nativeElement.getBoundingClientRect().height;
    const measure = (): number => heightOf(this.headerElement) + heightOf(this.pagesBar);
    const show = (height: number): void => {
      if (this.headerElement().nativeElement.isConnected)
        root.style.setProperty(SiteDocsComponent.HEADER_HEIGHT, `${height}${SiteDocsComponent.PIXELS}`);
    };
    // The height is set in an earlier phase than the outline's, whose first scroll to a section needs it. The header folds from its
    // own size observer, so the shell starts its observer after it, in the last phase, and measures the folded header in the same
    // pass; the other way round the browser reports a resize loop.
    afterNextRender({
      earlyRead: () => measure(),
      write: height => show(height),
      read: () => {
        const sizes = new ResizeObserver(() => show(measure()));
        sizes.observe(this.headerElement().nativeElement);
        sizes.observe(this.pagesBar().nativeElement);
        sizes.observe(this.host);
        destroyRef.onDestroy(() => {
          sizes.disconnect();
          root.style.removeProperty(SiteDocsComponent.HEADER_HEIGHT);
        });
      }
    });
  }

  protected toggleMenu(isOpen: boolean): void {
    this.isMenuOpen.set(isOpen);
    if (isOpen)
      this.header().menuOpen.set(false);
  }

  protected closeMenu(): void {
    this.isMenuOpen.set(false);
    this.pagesBarButton().focus();
  }

  protected choosePage(): void {
    if (!this.isMenuOpen())
      return;
    this.isMenuOpen.set(false);
    this.isHeadingToFocus = true;
  }

  protected followLink(event: MouseEvent): void {
    if (event.defaultPrevented || !SiteDocsLinkDirective.isPlain(event))
      return;
    const link = DomType.is(event.target, Element) ? event.target.closest<HTMLAnchorElement>(SiteDocsComponent.LINK) : null;
    if (Object.isNull(link) || link.target !== String.empty || link.origin !== this.document.location.origin)
      return;
    if (link.pathname === this.document.location.pathname && link.hash !== String.empty)
      return;
    event.preventDefault();
    void this.navigator.openAsync(this.navigator.treeOf(SiteDocsComponent.pathOf(link.pathname) + link.search + link.hash));
  }

  private focusHeadingAfterRender(): void {
    afterNextRender(() => this.focusHeading(), { injector: this.injector });
  }

  private focusHeading(): void {
    for (const heading of this.host.querySelectorAll<HTMLElement>(SiteDocsComponent.PAGE_HEADING)) {
      heading.tabIndex = SiteDocsComponent.FOCUS_TARGET_INDEX;
      heading.focus();
    }
  }

  private static pathOf(path: string): string {
    return path.length > SiteDocsComponent.ROOT.length && path.endsWith(SiteDocsComponent.ROOT) ? path.slice(0, -SiteDocsComponent.ROOT.length) : path;
  }
}
