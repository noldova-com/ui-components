/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal, viewChild } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListAlign } from "../../../../src/app/enums/virtual-list-align";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { FrameTickerFixture } from "../../../fixtures/frame-ticker.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

// Tall rows, as a reply history's are, so the rows a reveal adds above the drawn ones hold more than the view.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Rows" [kind]="kind()" [source]="source">
      <ng-template [nolVirtualRow]="source" let-item><div [attr.data-row]="item" [style.height.px]="item === 'r59' ? 400 : 180"></div></ng-template>
    </nol-virtual-list>
  `,
  styles: `nol-virtual-list { width: 400px; height: 300px; }`
})
class MeasuredRevealHostComponent {
  public readonly kind = signal(VirtualListKind.Feed);
  public readonly list = viewChild.required(VirtualListComponent);
  public readonly source: ArrayVirtualListSource<string> = new ArrayVirtualListSource(Array.from({ length: 60 }, (_, t) => `r${t}`), t => t, 180);
}

describe("VirtualListComponent measuring a drawn row before it renders the rows a reveal asked for", () => {
  let created: ComponentFixture<MeasuredRevealHostComponent>;
  let viewport: HTMLElement;

  function settledAsync(what: string): Promise<void> {
    return LayoutSettleFixture.settledAsync(what, () => `${viewport.scrollTop} ${viewport.scrollHeight} ${viewport.querySelectorAll("[data-row]").length}`, async () => {
      await RenderedFrameFixture.animationFramesAsync(4);
      await RenderedFrameFixture.nextAsync();
      await created.whenStable();
    });
  }

  // Opens the list at its end after it has shown the row and the rows above it, so the rows around it have their sizes and drawing them again,
  // even where the browser cut the scroll short, moves no row.
  async function openAtEndAsync(kind: VirtualListKind, row: number): Promise<void> {
    created = TestBed.createComponent(MeasuredRevealHostComponent);
    created.componentInstance.kind.set(kind);
    created.autoDetectChanges();
    await created.whenStable();
    viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
    await settledAsync("The opened list");
    created.componentInstance.list().reveal(row - 6, VirtualListAlign.Start);
    await settledAsync("The list above the row");
    created.componentInstance.list().reveal(row, VirtualListAlign.Start);
    await settledAsync("The list at the row");
    created.componentInstance.list().reveal(59, VirtualListAlign.End);
    await settledAsync("The list at its end");
  }

  function placeOf(row: number): number {
    const shown = viewport.querySelector<HTMLElement>(`[data-nol-row="${row}"]`);
    return Object.isNull(shown) ? Number.NaN : Math.round(shown.getBoundingClientRect().top - viewport.getBoundingClientRect().top);
  }

  // Asks for the row and gives the last row its new height from a size change's callback, as a host that sizes its rows does, so the browser measures
  // the last row again in that frame, before the list renders the rows it was asked for. The row's place is read in each frame from then on until
  // the list settles: in that frame by an observer of the last row made after the list's, which runs after the list's measure, the last script
  // before the paint, and then by a FrameTickerFixture.
  async function revealInMeasureAsync(row: number, part: number | null, height: number): Promise<readonly number[]> {
    const places: number[] = [];
    const tickers: FrameTickerFixture[] = [];
    const last = DomFixture.one(viewport, "[data-nol-row=\"59\"] [data-row]");
    const painted = new ResizeObserver(() => {
      painted.disconnect();
      places.push(placeOf(row));
      tickers.push(new FrameTickerFixture(() => places.push(placeOf(row))));
    });
    await new Promise<void>(resolve => {
      const observer = new ResizeObserver(() => {
        observer.disconnect();
        created.componentInstance.list().reveal(row, VirtualListAlign.Start, part);
        last.style.height = `${height}px`;
        painted.observe(last);
        resolve();
      });
      observer.observe(DomFixture.host(created));
    });
    try {
      await settledAsync("The revealed row");
    } finally {
      painted.disconnect();
      tickers.forEach(t => t.stop());
    }
    return places;
  }

  for (const kind of [VirtualListKind.Feed, VirtualListKind.Options])
    for (const [row, part] of [[30, null], [30, 120], [20, 170], [55, 120]] as const)
      for (const height of [100, 600])
        it(`shows row ${row}${Object.isNull(part) ? String.empty : ` ${part} pixels in`} at the view's top in every frame of a list of kind ${kind} when the last row's new height of ${height} is measured before the list renders it`, async () => {
          await openAtEndAsync(kind, row);

          const places = await revealInMeasureAsync(row, part, height);

          expect(places.length).toBeGreaterThan(1);
          expect(places).toEqual(places.map(() => 0 - (part ?? 0)));
          expect(placeOf(row)).toBe(0 - (part ?? 0));
        });
});
