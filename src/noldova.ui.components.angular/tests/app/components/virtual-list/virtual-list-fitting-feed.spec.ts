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
import { VirtualListEdge } from "../../../../src/app/enums/virtual-list-edge";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import type { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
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
      <nol-virtual-list label="Rows" [kind]="kind" [latest]="latest" [source]="source()" (positionChange)="positions.push($event)">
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
  public readonly latest: VirtualListEdge = VirtualListEdge.End;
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

  async function openAsync(zoom: number, heights: readonly number[]): Promise<void> {
    created = TestBed.createComponent(FittingFeedHostComponent);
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
    return Math.round((element.getBoundingClientRect().top - viewport.getBoundingClientRect().top) / viewport.currentCSSZoom);
  }

  // Whether the feed follows its end, which it does from the start and tells only once that changes, and whether Jump to latest shows.
  function following(): readonly [boolean, boolean] {
    return [created.componentInstance.positions.at(-1)?.isFollowing ?? true,
      DomFixture.one(DomFixture.host(created), ".nol-virtual-list-jump").classList.contains("nol-virtual-list-jump-shown")];
  }

  for (const zoom of [1, 2]) {
    it(`follows, with no Jump to latest, when a click opens a row and all rows still fit, at a zoom of ${zoom}`, async () => {
      await openAsync(zoom, [40, 40, 40]);

      await clickAsync(1, 180);

      expect([following(), placeOf(rowOf(1))]).toEqual([[true, false], 40]);
    });

    it(`keeps the reader's place and stops following when a click opens a row in a longer feed, at a zoom of ${zoom}`, async () => {
      await openAsync(zoom, Array.from({ length: 30 }, () => 40));
      const before = placeOf(rowOf(27));

      await clickAsync(27, 180);

      expect([before, placeOf(rowOf(27)), following()]).toEqual([180, 180, [false, true]]);
    });

    it(`shows a part of a row in the view's middle, at a zoom of ${zoom}`, async () => {
      await openAsync(zoom, Array.from({ length: 30 }, () => 40));
      const list = created.componentInstance.list();

      list.reveal(15, VirtualListAlign.Center);
      await settledAsync("The revealed row");
      list.reveal(15, VirtualListAlign.Center, DomFixture.one(rowOf(15), ".part"));
      await settledAsync("The revealed part");

      expect(placeOf(DomFixture.one(rowOf(15), ".part"))).toBe(140);
    });
  }

  it("follows once a row it was asked to show is all that kept it from its end and every row fits", async () => {
    await openAsync(1, [40, 40, 600]);
    created.componentInstance.list().reveal(0, VirtualListAlign.Start);
    await settledAsync("The revealed row");
    const held = following();

    await clickAsync(2, 40);

    expect([held, following()]).toEqual([[false, true], [true, false]]);
  });

  it("takes a press beside a row for one on the content, not on the scrollbar, at a zoom of 2, so the rows' height still follows a row", async () => {
    await openAsync(2, Array.from({ length: 30 }, () => 40));
    const before = viewport.scrollHeight;
    const clientX = viewport.getBoundingClientRect().left + viewport.clientWidth * 1.5;
    viewport.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX }));

    await resizeAsync(29, 140);
    const grown = viewport.scrollHeight - before;
    document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));

    expect(grown).toBe(100);
  });
});
