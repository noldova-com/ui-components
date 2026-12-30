/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, DOCUMENT, DestroyRef, ElementRef, type Signal, type WritableSignal, afterNextRender, computed, inject, input, signal, viewChild } from "@angular/core";
import { NavigationStart, Router } from "@angular/router";
import type { MarkdownIt } from "markdown-it";

import "@noldova/context.core";

import type { IMarkdownParser } from "../../interfaces/i-markdown.parser.js";
import { ComposingKey } from "../../models/composing-key.js";
import { DomType } from "../../models/dom-type.js";
import { MarkdownViewTokens } from "../../models/markdown-view-tokens.js";
import type { SiteDocsGroup } from "../../models/site-docs-group.js";
import { SiteDocsSearchIndex } from "../../models/site-docs-search-index.js";
import type { SiteDocsSearchResult } from "../../models/site-docs-search-result.js";
import { SiteDocsNavigator } from "../../services/site-docs-navigator.js";
import { SiteDocsLinkDirective } from "./site-docs-link.directive.js";
import { SiteDocsResources } from "./site-docs.resources.js";

@Component({
  selector: "nol-site-docs-search",
  host: {
    "tabindex": "-1",
    "(focus)": "focusField()",
    "(focusout)": "leave($event)"
  },
  imports: [SiteDocsLinkDirective],
  templateUrl: "./site-docs-search.component.html",
  styleUrl: "./site-docs-search.component.css"
})
export class SiteDocsSearchComponent {
  private static readonly NONE: number = -1;
  private static readonly OPTION_PREFIX: string = "nol-site-docs-search-option-";
  private static readonly DOWN: string = "ArrowDown";
  private static readonly UP: string = "ArrowUp";
  private static readonly ENTER: string = "Enter";
  private static readonly ESCAPE: string = "Escape";
  private static readonly HEADER_HEIGHT: string = "--nol-site-docs-header-height";

  public readonly groups = input.required<readonly SiteDocsGroup[]>();
  public readonly contentId = input.required<string>();

  protected readonly partResources: typeof SiteDocsResources = SiteDocsResources;
  protected readonly listId: string = "nol-site-docs-search-results";
  protected readonly query: WritableSignal<string> = signal(String.empty);
  protected readonly isClosed: WritableSignal<boolean> = signal(false);
  protected readonly active: WritableSignal<number> = signal(SiteDocsSearchComponent.NONE);
  protected readonly isOpen: Signal<boolean> = computed(() => !this.isClosed() && !String.isNullOrWhitespace(this.query()));
  protected readonly results: Signal<readonly SiteDocsSearchResult[]> = computed(() => this.index().search(this.query()));
  protected readonly activeId: Signal<string | null> = computed(() => this.isOpen() && this.active() !== SiteDocsSearchComponent.NONE ? this.optionId(this.active()) : null);
  protected readonly field: Signal<ElementRef<HTMLInputElement>> = viewChild.required("searchInput", { read: ElementRef });
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document: Document = inject(DOCUMENT);
  private readonly markdown: IMarkdownParser | null = inject(MarkdownViewTokens.parser);
  private readonly parser: WritableSignal<MarkdownIt | null> = signal(null);
  private readonly index: Signal<SiteDocsSearchIndex> = computed(() => new SiteDocsSearchIndex(this.groups(), this.contentId(), this.parser()));
  private readonly list: Signal<ElementRef<HTMLUListElement> | undefined> = viewChild("resultsList", { read: ElementRef });
  private readonly navigator: SiteDocsNavigator = inject(SiteDocsNavigator);

  public constructor() {
    const navigations = inject(Router).events.subscribe(event => {
      if (event instanceof NavigationStart)
        this.close();
    });
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => navigations.unsubscribe());
    afterNextRender(() => {
      const closeOnceAway = (): void => {
        if (this.isOpen() && this.isFieldAway())
          this.close();
      };
      this.document.addEventListener("scroll", closeOnceAway, { passive: true });
      destroyRef.onDestroy(() => this.document.removeEventListener("scroll", closeOnceAway));
    });
  }

  protected focusField(): void {
    this.field().nativeElement.focus();
  }

  protected optionId(index: number): string {
    return `${SiteDocsSearchComponent.OPTION_PREFIX}${index}`;
  }

  protected type(text: string): void {
    this.query.set(text);
    this.isClosed.set(false);
    this.active.set(SiteDocsSearchComponent.NONE);
    void this.readPagesAsync();
  }

  protected leave(event: FocusEvent): void {
    if (!DomType.is(event.relatedTarget, Node) || !this.host.contains(event.relatedTarget))
      this.close();
  }

  protected press(event: KeyboardEvent): void {
    if (ComposingKey.isComposing(event))
      return;
    switch (event.key) {
      case SiteDocsSearchComponent.DOWN:
        event.preventDefault();
        if (this.isFieldAway())
          this.field().nativeElement.scrollIntoView({ block: "nearest" });
        this.isClosed.set(false);
        this.move(Math.min(this.active() + 1, this.results().length - 1));
        break;
      case SiteDocsSearchComponent.UP:
        event.preventDefault();
        if (this.active() !== SiteDocsSearchComponent.NONE)
          this.move(Math.max(this.active() - 1, 0));
        break;
      case SiteDocsSearchComponent.ENTER:
        this.open(event);
        break;
      case SiteDocsSearchComponent.ESCAPE:
        event.preventDefault();
        if (this.isOpen())
          this.isClosed.set(true);
        else
          this.query.set(String.empty);
        this.active.set(SiteDocsSearchComponent.NONE);
        break;
    }
  }

  protected clear(): void {
    this.query.set(String.empty);
    this.active.set(SiteDocsSearchComponent.NONE);
  }

  private close(): void {
    this.isClosed.set(true);
    this.active.set(SiteDocsSearchComponent.NONE);
  }

  // Under a narrow window's header, once the page has scrolled that far.
  private isFieldAway(): boolean {
    const header = Number.parseFloat(getComputedStyle(this.document.documentElement).getPropertyValue(SiteDocsSearchComponent.HEADER_HEIGHT));
    return this.field().nativeElement.getBoundingClientRect().bottom <= header;
  }

  // The parser comes with the first page's text; until it is there, titles and groups are found.
  private async readPagesAsync(): Promise<void> {
    if (Object.isNull(this.markdown) || !Object.isNull(this.parser()))
      return;
    this.parser.set(this.markdown.parser() ?? await this.markdown.parserAsync());
  }

  private move(index: number): void {
    this.active.set(index);
    this.list()?.nativeElement.children.item(index)?.scrollIntoView({ block: "nearest" });
  }

  private open(event: KeyboardEvent): void {
    const result = this.isOpen() ? this.results().at(this.active()) : undefined;
    if (this.active() === SiteDocsSearchComponent.NONE || Object.isUndefined(result))
      return;
    event.preventDefault();
    this.clear();
    void this.navigator.openAsync(this.navigator.treeOf(result.page.link, result.fragment));
  }
}
