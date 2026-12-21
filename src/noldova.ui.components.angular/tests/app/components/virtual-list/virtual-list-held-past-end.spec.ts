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

// A view taller than the rows the list draws beyond it, whose rows below the asked one can shrink.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Rows" [kind]="kind()" [source]="source">
      <ng-template [nolVirtualRow]="source" let-item><div [attr.data-row]="item" [style.height.px]="shrunk().has(item) ? 2 : 180"></div></ng-template>
    </nol-virtual-list>
  `,
  styles: `nol-virtual-list { width: 400px; height: 1000px; }`
})
class HeldPastEndHostComponent {
  public readonly kind = signal(VirtualListKind.Feed);
  public readonly shrunk = signal(new Set<string>());
  public readonly list = viewChild.required(VirtualListComponent);
  public readonly source: ArrayVirtualListSource<string> = new ArrayVirtualListSource(Array.from({ length: 60 }, (_, t) => `r${t}`), t => t, 180);
}

// Row 50 is asked for at the view's top. Once the nine rows below it shrink to 2px, the end lies 802px or more above its place, more than a row
// beyond what the list draws past the view.
describe("VirtualListComponent holding a row whose place the rows below it leave past the end", () => {
  let created: ComponentFixture<HeldPastEndHostComponent>;
  let viewport: HTMLElement;

  function settledAsync(what: string): Promise<void> {
    return LayoutSettleFixture.settledAsync(what, () => `${viewport.scrollTop} ${viewport.scrollHeight} ${viewport.querySelectorAll("[data-row]").length}`, async () => {
      await RenderedFrameFixture.animationFramesAsync(4);
      await RenderedFrameFixture.nextAsync();
      await created.whenStable();
    });
  }

  function placeOf(row: number): number {
    const shown = viewport.querySelector<HTMLElement>(`[data-nol-row="${row}"]`);
    return Object.isNull(shown) ? Number.NaN : Math.round(shown.getBoundingClientRect().top - viewport.getBoundingClientRect().top);
  }

  // How far the drawn rows leave the view's top and bottom bare, as a frame paints them.
  function bare(): readonly [number, number] {
    const view = viewport.getBoundingClientRect();
    const rows = [...viewport.querySelectorAll<HTMLElement>("[data-nol-row]")].map(t => t.getBoundingClientRect()).filter(t => t.height > 0);
    if (rows.length === 0)
      return [view.height, view.height];
    const top = Math.min(...rows.map(t => t.top));
    const bottom = Math.max(...rows.map(t => t.bottom));
    return [Math.max(0, Math.round(top - view.top)), Math.max(0, Math.round(view.bottom - bottom))];
  }

  // Changes which rows are shrunk and reads, in each frame until the list settles, how bare the view is, after the list's measure in that frame.
  async function shrinkAsync(rows: readonly string[]): Promise<readonly (readonly [number, number])[]> {
    const frames: (readonly [number, number])[] = [];
    const ticker = new FrameTickerFixture(() => frames.push(bare()));
    try {
      created.componentInstance.shrunk.set(new Set(rows));
      await settledAsync("The list with its rows changed");
    } finally {
      ticker.stop();
    }
    return frames;
  }

  for (const kind of [VirtualListKind.Feed, VirtualListKind.Options])
    for (const part of [null, 120])
      it(`draws the rows at the view's top in every frame of a list of kind ${kind} at its end, and brings row 50${Object.isNull(part) ? String.empty : ` ${part} pixels in`} back once the rows below it are tall again`, async () => {
        created = TestBed.createComponent(HeldPastEndHostComponent);
        created.componentInstance.kind.set(kind);
        created.autoDetectChanges();
        await created.whenStable();
        viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
        await settledAsync("The opened list");
        created.componentInstance.list().reveal(50, VirtualListAlign.Start, part);
        await settledAsync("The revealed row");
        const before = placeOf(50);

        const shrunk = await shrinkAsync(Array.from({ length: 9 }, (_, t) => `r${51 + t}`));
        const end = viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop;
        const grown = await shrinkAsync([]);

        expect(before).toBe(0 - (part ?? 0));
        expect(shrunk.length).toBeGreaterThan(1);
        expect(shrunk).toEqual(shrunk.map(() => [0, 0]));
        expect(Math.round(end)).toBe(0);
        expect(grown).toEqual(grown.map(() => [0, 0]));
        expect(placeOf(50)).toBe(0 - (part ?? 0));
      });
});
