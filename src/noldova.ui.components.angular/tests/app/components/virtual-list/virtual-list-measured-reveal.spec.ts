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
import { BareViewFixture } from "../../../fixtures/bare-view.fixture";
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
    return Object.isNull(shown) ? Number.NaN : shown.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
  }

  // Asks for the row and changes the last row from a size change's callback, as a host that sizes its rows does, so the browser measures the last row
  // again in that frame, before the list renders the rows it was asked for. The row's place and how bare the view is are read in each frame from then
  // on until the list settles: in that frame by an observer of the changed element made after the list's, which runs after the list's measure, the
  // last script before the paint, and then by a FrameTickerFixture.
  async function revealInMeasureAsync(row: number, part: number | null, change: (last: HTMLElement) => HTMLElement): Promise<readonly string[]> {
    const frames: string[] = [];
    const read = (): number => frames.push(`${placeOf(row)} ${BareViewFixture.of(viewport).toString()}`);
    const tickers: FrameTickerFixture[] = [];
    const last = DomFixture.one(viewport, "[data-nol-row=\"59\"]");
    const painted = new ResizeObserver(() => {
      painted.disconnect();
      read();
      tickers.push(new FrameTickerFixture(read));
    });
    await new Promise<void>(resolve => {
      const observer = new ResizeObserver(() => {
        observer.disconnect();
        created.componentInstance.list().reveal(row, VirtualListAlign.Start, part);
        painted.observe(change(last));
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
    return frames;
  }

  function resize(height: number): (last: HTMLElement) => HTMLElement {
    return last => {
      const shown = DomFixture.one(last, "[data-row]");
      shown.style.height = `${height}px`;
      return shown;
    };
  }

  function narrow(last: HTMLElement): HTMLElement {
    last.style.width = "300px";
    return last;
  }

  for (const kind of [VirtualListKind.Feed, VirtualListKind.Options])
    for (const [row, part] of [[30, null], [30, 120], [30, 120.375], [20, 170], [55, 120]] as const)
      for (const height of [100, 600])
        it(`shows row ${row}${Object.isNull(part) ? String.empty : ` ${part} pixels in`} at the view's top in every frame of a list of kind ${kind} when the last row's new height of ${height} is measured before the list renders it`, async () => {
          await openAtEndAsync(kind, row);

          const frames = await revealInMeasureAsync(row, part, resize(height));

          expect(frames.length).toBeGreaterThan(1);
          expect(frames).toEqual(frames.map(() => `${0 - (part ?? 0)} 0/0/0`));
          expect(placeOf(row)).toBe(0 - (part ?? 0));
        });

  // The list's measure in that frame finds no height changed, so the row's place waits for the render that draws the rows around it.
  for (const kind of [VirtualListKind.Feed, VirtualListKind.Options])
    for (const [row, part] of [[30, null], [30, 120]] as const)
      it(`shows row ${row}${Object.isNull(part) ? String.empty : ` ${part} pixels in`} at the view's top with rows over the whole view in every frame of a list of kind ${kind} when only the last row's width changes as it is asked for`, async () => {
        await openAtEndAsync(kind, row);

        const frames = await revealInMeasureAsync(row, part, narrow);

        expect(frames.length).toBeGreaterThan(1);
        expect(frames.filter(t => !t.endsWith(" 0/0/0") || (t !== `${0 - (part ?? 0)} 0/0/0` && !t.startsWith("NaN")))).toEqual([]);
        expect(placeOf(row)).toBe(0 - (part ?? 0));
      });
});
