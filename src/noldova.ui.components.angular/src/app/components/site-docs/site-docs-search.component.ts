/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, ElementRef, type Signal, type WritableSignal, computed, inject, input, signal, viewChild } from "@angular/core";
import { Router, RouterLink } from "@angular/router";

import "@noldova/context.core";

import type { SiteDocsGroup } from "../../models/site-docs-group.js";
import { SiteDocsSearchIndex } from "../../models/site-docs-search-index.js";
import type { SiteDocsSearchResult } from "../../models/site-docs-search-result.js";
import { SiteDocsResources } from "./site-docs.resources.js";

@Component({
  selector: "nol-site-docs-search",
  host: {
    "tabindex": "-1",
    "(focus)": "focusField()"
  },
  imports: [RouterLink],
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

  public readonly groups = input.required<readonly SiteDocsGroup[]>();

  protected readonly partResources: typeof SiteDocsResources = SiteDocsResources;
  protected readonly listId: string = "nol-site-docs-search-results";
  protected readonly query: WritableSignal<string> = signal(String.empty);
  protected readonly isClosed: WritableSignal<boolean> = signal(false);
  protected readonly active: WritableSignal<number> = signal(SiteDocsSearchComponent.NONE);
  protected readonly isOpen: Signal<boolean> = computed(() => !this.isClosed() && !String.isNullOrWhitespace(this.query()));
  protected readonly results: Signal<readonly SiteDocsSearchResult[]> = computed(() => this.index().search(this.query()));
  protected readonly activeId: Signal<string | null> = computed(() => this.isOpen() && this.active() !== SiteDocsSearchComponent.NONE ? this.optionId(this.active()) : null);
  protected readonly field: Signal<ElementRef<HTMLInputElement>> = viewChild.required("searchInput", { read: ElementRef });
  private readonly index: Signal<SiteDocsSearchIndex> = computed(() => new SiteDocsSearchIndex(this.groups()));
  private readonly list: Signal<ElementRef<HTMLUListElement> | undefined> = viewChild("resultsList", { read: ElementRef });
  private readonly router: Router = inject(Router);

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
  }

  protected press(event: KeyboardEvent): void {
    switch (event.key) {
      case SiteDocsSearchComponent.DOWN:
        event.preventDefault();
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
    void this.router.navigateByUrl(result.link);
  }
}
