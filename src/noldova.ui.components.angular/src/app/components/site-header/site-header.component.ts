/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, DOCUMENT, DestroyRef, ElementRef, Injector, type Signal, type WritableSignal, afterNextRender, afterRenderEffect, computed, contentChildren, inject, input,
  linkedSignal, model, signal, untracked, viewChild } from "@angular/core";

import "@noldova/context.core";

import { SiteWordmarkSize } from "../../enums/site-wordmark-size.js";
import type { IResizeObservers } from "../../interfaces/i-resize-observers.js";
import { ElementVisibility } from "../../models/element-visibility.js";
import { ResizeTokens } from "../../models/resize-tokens.js";
import type { SiteLink } from "../../models/site-link.js";
import type { SiteSocialLink } from "../../models/site-social-link.js";
import { ButtonComponent } from "../button/button.component.js";
import { IconButtonComponent } from "../icon-button/icon-button.component.js";
import { SiteLockupComponent } from "../site-lockup/site-lockup.component.js";
import { SiteLockupResources } from "../site-lockup/site-lockup.resources.js";
import { SiteThemeSwitchComponent } from "../site-theme-switch/site-theme-switch.component.js";
import { SiteHeaderResources } from "./site-header.resources.js";
import { SiteSearchDirective } from "./site-search.directive.js";

@Component({
  selector: "nol-site-header",
  templateUrl: "./site-header.component.html",
  styleUrl: "./site-header.component.css",
  imports: [ButtonComponent, IconButtonComponent, SiteLockupComponent, SiteThemeSwitchComponent],
  host: {
    "class": "nol-site-header",
    "role": "banner",
    "[class.nol-site-header-wide]": "wide()",
    "[class.nol-site-header-translucent]": "translucent()",
    "[class.nol-site-header-open]": "menuOpen()",
    "[class.nol-site-header-searching]": "searchOpen()",
    "[class.nol-site-header-with-search]": "hasSearch()",
    "[class.nol-site-header-scrolled]": "isScrolled()",
    "(window:scroll)": "readScroll()",
    "(keydown.escape)": "closeLayers()",
    "(document:click)": "closeOutside($event)"
  }
})
export class SiteHeaderComponent {
  private static nextId: number = 0;

  public readonly wordmark = input.required<string>();
  public readonly wordmarkDark = input<string | null>(null);
  public readonly wordmarkRatio = input<number>(SiteLockupResources.wordmarkRatio);
  public readonly name = input<string | null>(null);
  public readonly homeHref = input<string>(SiteLockupResources.homeHref);
  public readonly homeLabel = input<string | null>(null);
  public readonly wordmarkSize = input<SiteWordmarkSize>(SiteWordmarkSize.Small);
  public readonly icon = input<string | null>(null);
  public readonly iconDark = input<string | null>(null);
  public readonly iconRatio = input<number>(1);
  public readonly version = input<string | null>(null);
  public readonly versionHref = input<string | null>(null);
  public readonly links = input<readonly SiteLink[]>([]);
  public readonly social = input<readonly SiteSocialLink[]>([]);
  public readonly downloadHref = input<string | null>(null);
  public readonly downloadLabel = input<string>(SiteHeaderResources.downloadLabel);
  public readonly wide = input<boolean>(false);
  public readonly translucent = input<boolean>(true);
  public readonly contentId = input<string | null>(null);
  public readonly menuOpen = model<boolean>(false);
  public readonly searchOpen = model<boolean>(false);

  protected readonly partResources: typeof SiteHeaderResources = SiteHeaderResources;
  private readonly headerId: number = SiteHeaderComponent.nextId++;
  protected readonly menuId: string = `${SiteHeaderResources.menuIdPrefix}${this.headerId}`;
  protected readonly searchId: string = `${SiteHeaderResources.searchIdPrefix}${this.headerId}`;
  private readonly injector: Injector = inject(Injector);
  private readonly document: Document = inject(DOCUMENT);
  protected readonly isScrolled: WritableSignal<boolean> = signal(false);
  // The lockup's icon's proportions, once its file is drawn at them, so the header measures again when a wide icon loads.
  protected readonly drawnIconRatio: WritableSignal<number> = linkedSignal(() => this.iconRatio());
  private readonly isSearchFromButton: WritableSignal<boolean> = linkedSignal({ source: this.searchOpen, computation: () => false });
  private readonly searches: Signal<readonly SiteSearchDirective[]> = contentChildren(SiteSearchDirective);
  protected readonly hasSearch: Signal<boolean> = computed(() => this.searches().length > 0);
  protected readonly hasDownload: Signal<boolean> = computed(() => !String.isNullOrEmpty(this.downloadHref()));
  private readonly menuButton: Signal<ElementRef<HTMLButtonElement>> = viewChild.required<string, ElementRef<HTMLButtonElement>>("menuButton", { read: ElementRef });
  private readonly searchButton: Signal<ElementRef<HTMLButtonElement>> = viewChild.required<string, ElementRef<HTMLButtonElement>>("searchButton", { read: ElementRef });
  private readonly searchPanel: Signal<ElementRef<HTMLElement>> = viewChild.required<string, ElementRef<HTMLElement>>("searchPanel", { read: ElementRef });
  private readonly menuPanel: Signal<ElementRef<HTMLElement>> = viewChild.required<string, ElementRef<HTMLElement>>("menuPanel", { read: ElementRef });
  private readonly brand: Signal<ElementRef<HTMLElement>> = viewChild.required<string, ElementRef<HTMLElement>>("brand", { read: ElementRef });
  private readonly nav: Signal<ElementRef<HTMLElement> | undefined> = viewChild<ElementRef<HTMLElement>>("nav");
  private readonly width: Signal<ElementRef<HTMLElement>> = viewChild.required<string, ElementRef<HTMLElement>>("width", { read: ElementRef });
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly observers: IResizeObservers = inject(ResizeTokens.observers);
  private readonly destroyRef: DestroyRef = inject(DestroyRef);

  public constructor() {
    // A page opened part way down, or reloaded there, starts scrolled. The header measures again when its width changes or
    // fonts load, and on any change of what it measures.
    afterNextRender(() => {
      this.readScroll();
      const fit = (): void => this.fitHeader();
      const observer = this.observers.create(fit);
      observer.observe(this.width().nativeElement);
      this.document.fonts.addEventListener(SiteHeaderResources.fontsLoadedEvent, fit);
      this.destroyRef.onDestroy(() => {
        observer.disconnect();
        this.document.fonts.removeEventListener(SiteHeaderResources.fontsLoadedEvent, fit);
      });
    });
    afterRenderEffect(() => {
      this.name();
      this.version();
      this.versionHref();
      this.wordmark();
      this.wordmarkRatio();
      this.wordmarkSize();
      this.icon();
      this.drawnIconRatio();
      this.hasDownload();
      this.downloadLabel();
      this.hasSearch();
      this.wide();
      this.links();
      this.social();
      untracked(() => this.fitHeader());
    });
  }

  protected readScroll(): void {
    this.isScrolled.set(this.document.documentElement.scrollTop > 0);
  }

  protected maskOf(link: SiteSocialLink): string {
    return SiteLockupResources.formatMask(link.icon);
  }

  protected toggleMenu(): void {
    const isOpening = !this.menuOpen();
    this.menuOpen.set(isOpening);
    this.searchOpen.set(false);
    if (isOpening)
      afterNextRender(() => {
        const stops = [...this.menuPanel().nativeElement.querySelectorAll<HTMLElement>(SiteHeaderResources.menuStops)].filter(t => t.tabIndex >= 0 && ElementVisibility.isDrawn(t));
        for (const stop of stops.slice(0, 1))
          stop.focus();
      }, { injector: this.injector });
  }

  protected toggleSearch(): void {
    if (this.searchOpen()) {
      this.closeSearch();
      return;
    }
    this.searchOpen.set(true);
    this.isSearchFromButton.set(true);
    this.menuOpen.set(false);
    afterNextRender(() => {
      for (const search of this.searches())
        search.focus();
    }, { injector: this.injector });
  }

  protected closeLayers(): void {
    this.closeSearch();
    this.closeMenu();
  }

  protected closeOutside(event: MouseEvent): void {
    const path = event.composedPath();
    if (!this.isSearchFromButton() || path.includes(this.searchPanel().nativeElement) || path.includes(this.searchButton().nativeElement))
      return;
    this.searchOpen.set(false);
  }

  private closeSearch(): void {
    if (!this.searchOpen())
      return;
    this.searchOpen.set(false);
    this.searchButton().nativeElement.focus();
  }

  private closeMenu(): void {
    if (!this.menuOpen())
      return;
    this.menuOpen.set(false);
    this.menuButton().nativeElement.focus();
  }

  protected leaveMenu(): void {
    this.menuOpen.set(false);
  }

  // The header draws its menu up to 47.5rem wide, and wider only where its lockup, links and actions don't stand apart by
  // at least the links' own gap with no part cut. The row is read without the collapsed class, whatever the last reading
  // was, and with the measured class, so its links stand on one line as the row draws them; the classes change before the
  // page paints. The class, not a style query, draws the menu, so browsers without style queries draw it too.
  private fitHeader(): void {
    this.host.classList.add(SiteHeaderResources.measuredClass);
    this.host.classList.remove(SiteHeaderResources.collapsedClass);
    this.host.classList.toggle(SiteHeaderResources.collapsedClass, this.isNarrow() || !this.rowFits());
    this.fitBrand();
  }

  private isNarrow(): boolean {
    const fontSize = Number.parseFloat(getComputedStyle(this.host.ownerDocument.documentElement).fontSize);
    return this.width().nativeElement.getBoundingClientRect().width <= SiteHeaderResources.collapsedWidth * fontSize;
  }

  // Whether the row's lockup, links and actions stand apart. An action counts where it draws a box, a check every
  // supported browser has.
  private rowFits(): boolean {
    const brand = this.brand().nativeElement;
    if (brand.scrollWidth > brand.clientWidth)
      return false;
    const nav = this.nav()?.nativeElement;
    if (Object.isUndefined(nav))
      return true;
    const links = [...nav.children].map(t => t.getBoundingClientRect());
    const gap = Number.parseFloat(getComputedStyle(nav).columnGap) - SiteHeaderResources.fitSlack;
    const actions = [...this.host.querySelectorAll<HTMLElement>(SiteHeaderResources.rowActions)].filter(t => t.getClientRects().length > 0).map(t => t.getBoundingClientRect().left);
    return Math.min(...links.map(t => t.left)) - brand.getBoundingClientRect().right >= gap && Math.min(...actions) - Math.max(...links.map(t => t.right)) >= gap;
  }

  // The lockup gives its width up from the name, which ends with an ellipsis before the version moves, and then from its
  // wordmark, which narrows below its height in its proportions; so the lockup and the version fit while neither is cut.
  // That is read with the theme switch in the bar, whatever the last reading was, so a reading never depends on the one
  // before it. The observer watches only an element across the header's width, which neither class resizes, and the
  // classes change before the page paints.
  private fitBrand(): void {
    this.host.classList.remove(SiteHeaderResources.compactClass);
    const brand = this.brand().nativeElement;
    const name = brand.querySelector<HTMLElement>(SiteHeaderResources.lockupName);
    const isNarrowed = [...brand.querySelectorAll<HTMLElement>(SiteHeaderResources.lockupWordmark)]
      .some(t => t.getBoundingClientRect().width < t.getBoundingClientRect().height * this.wordmarkRatio() - SiteHeaderResources.fitSlack);
    this.host.classList.toggle(SiteHeaderResources.compactClass, isNarrowed || (!Object.isNull(name) && name.scrollWidth > name.clientWidth));
  }
}
