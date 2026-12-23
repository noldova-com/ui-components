/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal, viewChild } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import "@noldova/context.core";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListAlign } from "../../../../src/app/enums/virtual-list-align";
import { VirtualListEdge } from "../../../../src/app/enums/virtual-list-edge";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import type { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
import { CssZoomFixture } from "../../../fixtures/css-zoom.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

class SizedRow {
  public readonly id: string;
  public readonly height: number;

  public constructor(id: string, height: number) {
    this.id = id;
    this.height = height;
  }
}

@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <div [style.zoom]="zoom()">
      <nol-virtual-list label="Rows" [kind]="kind" [latest]="latest()" [source]="source()" (positionChange)="positions.push($event)">
        <ng-template [nolVirtualRow]="source()" let-item>
          <div data-nol-resizes-row [attr.data-row]="item.id" [style.height.px]="item.height"><div class="part"></div></div>
        </ng-template>
      </nol-virtual-list>
    </div>
  `,
  styles: "nol-virtual-list { width: 400px; height: 300px; --nol-virtual-list-slot-gap: 0px; } .part { height: 20px; }"
})
class FittingFeedHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly latest = signal(VirtualListEdge.End);
  public readonly zoom = signal(1);
  public readonly list = viewChild.required(VirtualListComponent);
  public readonly positions: VirtualListPosition[] = [];
  public readonly source = signal(new ArrayVirtualListSource<SizedRow>([], t => t.id));
}

// The view is 300px high, and a CSS zoom of 2 around it draws all of it twice as large.
describe("VirtualListComponent whose feed fits its view", () => {
  let created: ComponentFixture<FittingFeedHostComponent>;
  let viewport: HTMLElement;

  function settledAsync(what: string): Promise<void> {
    return LayoutSettleFixture.settledAsync(what, () => `${viewport.scrollTop} ${viewport.scrollHeight} ${viewport.clientHeight}`, async () => {
      await RenderedFrameFixture.nextAsync();
      await created.whenStable();
    });
  }

  async function openAsync(zoom: number, heights: readonly number[], latest: VirtualListEdge = VirtualListEdge.End): Promise<void> {
    created = TestBed.createComponent(FittingFeedHostComponent);
    created.componentInstance.latest.set(latest);
    created.componentInstance.zoom.set(zoom);
    created.componentInstance.source.set(new ArrayVirtualListSource(heights.map((t, u) => new SizedRow(`row ${u}`, t)), t => t.id, 40));
    created.autoDetectChanges();
    await created.whenStable();
    viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
    await settledAsync("The opened feed");
  }

  function rowOf(index: number): HTMLElement {
    return DomFixture.one(viewport, `[data-row="row ${index}"]`);
  }

  async function resizeAsync(index: number, height: number): Promise<void> {
    created.componentInstance.source().replace(index, [new SizedRow(`row ${index}`, height)]);
    await settledAsync("The feed with a resized row");
  }

  async function clickAsync(index: number, height: number): Promise<void> {
    rowOf(index).click();
    await resizeAsync(index, height);
  }

  // How far a row's top stands below the view's, in the view's own pixels.
  function placeOf(element: Element): number {
    return Math.round((element.getBoundingClientRect().top - viewport.getBoundingClientRect().top) / created.componentInstance.zoom());
  }

  // Whether the feed follows its newest row, which it does from the start and tells only once that changes, and whether Jump to latest shows.
  function following(): readonly [boolean, boolean] {
    return [created.componentInstance.positions.at(-1)?.isFollowing ?? true,
      DomFixture.one(DomFixture.host(created), ".nol-virtual-list-jump").classList.contains("nol-virtual-list-jump-shown")];
  }

  for (const latest of Object.values(VirtualListEdge))
    for (const zoom of [1, 2]) {
      const where = `with the newest row at the ${latest.toLowerCase()}, at a zoom of ${zoom}`;

      it(`follows, with no Jump to latest, when a click opens a row and all rows still fit, ${where}`, async () => {
        await openAsync(zoom, [40, 40, 40], latest);

        await clickAsync(1, 180);

        expect([following(), placeOf(rowOf(1))]).toEqual([[true, false], 40]);
      });

      it(`follows, with no Jump to latest, when it is asked to show a row or a part and all rows fit, ${where}`, async () => {
        await openAsync(zoom, [40, 40, 40, 40, 40], latest);
        const list = created.componentInstance.list();
        const shown: unknown[] = [];

        for (const index of [0, 4])
          for (const part of [null, 0, 20]) {
            list.reveal(index, VirtualListAlign.Start, part);
            await settledAsync("The revealed row");
            shown.push([following(), viewport.scrollTop]);
          }

        expect(shown).toEqual(shown.map(() => [[true, false], 0]));
        expect(shown.length).toBe(6);
      });

      for (const part of [null, 0])
        for (const isClicked of [false, true])
          it(`follows once ${isClicked ? "a click" : "a change"} makes every row fit while it holds ${Object.isNull(part) ? "a row" : "a part"} it was asked to show, ${where}`, async () => {
            const isAtStart = latest === VirtualListEdge.Start;
            const [tall, held] = isAtStart ? [4, 4] : [0, 0];
            await openAsync(zoom, Array.from({ length: 5 }, (_, t) => t === tall ? 600 : 40), latest);
            created.componentInstance.list().reveal(held, VirtualListAlign.Start, part);
            await settledAsync("The revealed row");
            const before = [following(), viewport.scrollTop];

            await (isClicked ? clickAsync(tall, 40) : resizeAsync(tall, 40));

            expect([before, following(), viewport.scrollTop]).toEqual([[[false, true], isAtStart ? 160 : 0], [true, false], 0]);
          });

      it(`shows a part of a row in the view's middle, ${where}`, async () => {
        await openAsync(zoom, Array.from({ length: 30 }, () => 40), latest);
        const list = created.componentInstance.list();

        list.reveal(15, VirtualListAlign.Center);
        await settledAsync("The revealed row");
        list.reveal(15, VirtualListAlign.Center, DomFixture.one(rowOf(15), ".part"));
        await settledAsync("The revealed part");

        expect(placeOf(DomFixture.one(rowOf(15), ".part"))).toBe(140);
      });
    }

  for (const zoom of [1, 2])
    it(`keeps the reader's place and stops following when a click opens a row in a longer feed, at a zoom of ${zoom}`, async () => {
      await openAsync(zoom, Array.from({ length: 30 }, () => 40));
      const before = placeOf(rowOf(27));

      await clickAsync(27, 180);

      expect([before, placeOf(rowOf(27)), following()]).toEqual([180, 180, [false, true]]);
    });

  it("keeps its rows' heights, a shown part's place and its following in a browser without currentCSSZoom", async () => {
    CssZoomFixture.withhold();
    await openAsync(1, [40, 40, 40]);
    await clickAsync(1, 180);
    const opened = [following(), placeOf(rowOf(1)), placeOf(rowOf(2))];
    created.componentInstance.source.set(new ArrayVirtualListSource(Array.from({ length: 30 }, (_, t) => new SizedRow(`row ${t}`, 40)), t => t.id, 40));
    await settledAsync("The longer feed");
    const list = created.componentInstance.list();
    list.reveal(15, VirtualListAlign.Center);
    await settledAsync("The revealed row");
    list.reveal(15, VirtualListAlign.Center, DomFixture.one(rowOf(15), ".part"));
    await settledAsync("The revealed part");

    expect([opened, placeOf(DomFixture.one(rowOf(15), ".part"))]).toEqual([[[true, false], 40, 220], 140]);
  });

  it.each([[2, true], [1, false]])("takes a press beside a row for one on the content, not on the scrollbar, so the rows' height still follows a row, at a zoom of %i, with currentCSSZoom: %s", async (zoom, hasZoom) => {
    if (!hasZoom)
      CssZoomFixture.withhold();
    await openAsync(zoom, Array.from({ length: 30 }, () => 40));
    const before = viewport.scrollHeight;
    const clientX = viewport.getBoundingClientRect().left + viewport.clientWidth * 0.75 * zoom;
    viewport.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX }));

    await resizeAsync(29, 140);
    const grown = viewport.scrollHeight - before;
    document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));

    expect(grown).toBe(100);
  });
});
