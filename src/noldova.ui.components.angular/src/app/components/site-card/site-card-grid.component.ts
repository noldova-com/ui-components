/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, DestroyRef, ElementRef, type Signal, type WritableSignal, afterNextRender, afterRenderEffect, computed, contentChildren, inject, input, signal,
  untracked } from "@angular/core";

import "@noldova/context.core";

import type { IResizeObservers } from "../../interfaces/i-resize-observers.js";
import { ResizeTokens } from "../../models/resize-tokens.js";
import { SiteCardComponent } from "./site-card.component.js";

@Component({
  selector: "nol-site-card-grid",
  template: "<ng-content />",
  styleUrl: "./site-card-grid.component.css",
  host: {
    "class": "nol-site-card-grid",
    "[class.nol-site-card-grid-fixed]": "hasColumns()",
    "[style.--nol-site-card-grid-columns]": "columns()",
    "[style.--nol-site-card-grid-last-wide]": "wideSpan()",
    "[style.--nol-site-card-grid-last-tablet]": "tabletSpan()",
    "[style.--nol-site-card-grid-last-span]": "fitSpan()",
    "[style.--nol-site-card-grid-last-column]": "fitColumn()"
  }
})
export class SiteCardGridComponent {
  private static readonly TABLET_COLUMNS: number = 2;
  private static readonly FIT_COLUMN: string = "1 / -1";

  public readonly columns = input<number | null>(null);

  private readonly cards = contentChildren(SiteCardComponent);
  protected readonly hasColumns: Signal<boolean> = computed(() => !Object.isNull(this.columns()));
  // The columns the last card spans, so it fills what its row leaves: on a wide screen, and on a tablet's two columns.
  protected readonly wideSpan: Signal<number | null> = computed(() => {
    const columns = this.columns();
    return Object.isNull(columns) ? null : SiteCardGridComponent.lastSpan(this.cards().length, columns);
  });
  protected readonly tabletSpan: Signal<number | null> = computed(() =>
    Object.isNull(this.columns()) ? null : SiteCardGridComponent.lastSpan(this.cards().length, SiteCardGridComponent.TABLET_COLUMNS));
  // The columns the last card spans when it would sit alone on its row, as the columns input already gives; null leaves it
  // to the columns input, or one column.
  protected readonly fitSpan: WritableSignal<number | null> = signal<number | null>(null);
  // Such a card runs to the row's end line, so it never adds a column the grid then counts as its own.
  protected readonly fitColumn: Signal<string | null> = computed(() => Object.isNull(this.fitSpan()) ? null : SiteCardGridComponent.FIT_COLUMN);
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly observers: IResizeObservers = inject(ResizeTokens.observers);
  private readonly destroyRef: DestroyRef = inject(DestroyRef);

  public constructor() {
    // The grid measures its columns again when its width, its cards or its columns input change.
    afterNextRender(() => {
      const observer = this.observers.create(() => this.fitLastCard());
      observer.observe(this.host);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
    afterRenderEffect(() => {
      this.cards();
      this.columns();
      untracked(() => this.fitLastCard());
    });
  }

  private fitLastCard(): void {
    const count = this.cards().length;
    const tracks = getComputedStyle(this.host).gridTemplateColumns.split(" ").filter(t => Number.parseFloat(t) > 0).length;
    this.fitSpan.set(count % tracks === 1 ? tracks : null);
  }

  private static lastSpan(count: number, columns: number): number {
    return columns - (Math.max(count, 1) - 1) % columns;
  }
}
