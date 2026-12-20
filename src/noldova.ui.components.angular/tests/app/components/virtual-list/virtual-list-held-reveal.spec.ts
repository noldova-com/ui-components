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

class HeldRow {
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
    <nol-virtual-list label="Rows" [kind]="kind" [latest]="latest()" [source]="source()" [style.height.px]="height()" (positionChange)="positions.push($event)">
      <ng-template [nolVirtualRow]="source()" let-item><div data-nol-resizes-row [attr.data-row]="item.id" [style.height.px]="item.height"></div></ng-template>
    </nol-virtual-list>
  `,
  styles: `nol-virtual-list { width: 400px; }`
})
class HeldRevealHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly latest = signal(VirtualListEdge.End);
  public readonly height = signal(300);
  public readonly list = viewChild.required(VirtualListComponent);
  public readonly positions: VirtualListPosition[] = [];
  public readonly source = signal(new ArrayVirtualListSource<HeldRow>([], t => t.id));
}

// The row asked for is 60px tall and shown in the middle of a 300px view. Towards the feed's end stand a 40px row and 480px more, so the view is 400px
// from that end. A change leaves 100px of those, none, or 60px less than the view needs.
describe("VirtualListComponent holding a row it was asked to show as its feed's end comes near", () => {
  const places = ["just inside the follow's reach", "exactly at the end", "past the end, where the browser clamps"] as const;
  let created: ComponentFixture<HeldRevealHostComponent>;
  let viewport: HTMLElement;
  let isAtEnd: boolean;

  function settledAsync(what: string): Promise<void> {
    return LayoutSettleFixture.settledAsync(what, () => `${viewport.scrollTop} ${viewport.scrollHeight} ${viewport.clientHeight}`, async () => {
      await RenderedFrameFixture.nextAsync();
      await created.whenStable();
    });
  }

  async function openAsync(latest: VirtualListEdge, ending: readonly number[]): Promise<void> {
    isAtEnd = latest === VirtualListEdge.End;
    const rows = [...Array.from({ length: 30 }, (_, t) => new HeldRow(`far ${t}`, 60)), new HeldRow("asked", 60), new HeldRow("near", 40),
      ...ending.map((t, u) => new HeldRow(`end ${u}`, t))];
    created = TestBed.createComponent(HeldRevealHostComponent);
    created.componentInstance.latest.set(latest);
    created.componentInstance.source.set(new ArrayVirtualListSource(isAtEnd ? rows : rows.toReversed(), t => t.id, 60));
    created.autoDetectChanges();
    await created.whenStable();
    viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
    await settledAsync("The opened feed");
  }

  function rowOf(id: string): HTMLElement {
    return DomFixture.one(viewport, `[data-row="${id}"]`);
  }

  function indexOf(id: string): number {
    return Number(rowOf(id).closest("[data-nol-row]")?.getAttribute("data-nol-row"));
  }

  async function revealAsync(what: string): Promise<void> {
    const list = created.componentInstance.list();
    const asked = isAtEnd ? 30 : created.componentInstance.source().length() - 31;
    list.reveal(asked, VirtualListAlign.Center, what === "an offset into a row" ? 30 : null);
    await settledAsync("The revealed row");
    if (what === "an element in a row")
      list.reveal(asked, VirtualListAlign.Center, rowOf("asked"));
    if (what === "a held element")
      list.hold(asked, rowOf("asked"));
    await settledAsync("The held row");
  }

  // Where the asked row's top stands below the view's, and whether the feed follows its end.
  function shown(): readonly [number, boolean | undefined] {
    const place = Math.round(rowOf("asked").getBoundingClientRect().top - viewport.getBoundingClientRect().top);
    return [place, created.componentInstance.positions.at(-1)?.isFollowing];
  }

  async function changeAsync(change: string, size: number): Promise<void> {
    const source = created.componentInstance.source();
    if (change === "the view's height")
      created.componentInstance.height.set(size);
    else if (change === "a row's own height")
      source.replace(indexOf("end 0"), [new HeldRow("end 0", size)]);
    else {
      const count = source.length() - 32;
      const wanted = size / 20;
      if (wanted < count)
        source.remove(isAtEnd ? 32 + wanted : 0, count - wanted);
      else {
        const added = Array.from({ length: wanted - count }, (_, t) => new HeldRow(`end ${count + t}`, 20));
        source.insert(isAtEnd ? source.length() : 0, isAtEnd ? added : added.toReversed());
      }
    }
    await settledAsync("The changed feed");
  }

  async function scrollToEndAsync(): Promise<void> {
    viewport.dispatchEvent(new WheelEvent("wheel"));
    viewport.scrollTop = isAtEnd ? viewport.scrollHeight : 0;
    await settledAsync("The feed the reader scrolled to its end");
  }

  for (const [latest, name] of [[VirtualListEdge.End, "newest row last"], [VirtualListEdge.Start, "newest row first"]] as const)
    for (const what of ["a row", "an offset into a row", "an element in a row", "a held element"])
      for (const change of ["a row's own height", "rows taken out and added", "the view's height"])
        for (const [index, place] of places.entries()) {
          const isView = change === "the view's height";
          // A row keeps the view's middle as the view grows. A part keeps its distance from the view's top, so the first row stays as far above it.
          if (isView && what !== "a row" && latest === VirtualListEdge.Start)
            continue;
          const full = isView ? 300 : 480;
          const sizes = isView ? what === "a row" ? [900, 1100, 1220] : [600, 700, 760] : [180, 80, 20];
          const size = sizes[index] ?? full;
          const middle = isView && what === "a row" ? (size - 60) / 2 : 120;
          const clamped = index < 2 ? 0 : latest === VirtualListEdge.End ? 60 : -60;

          it(`keeps ${what} in place in a feed with its ${name} when ${change} bring the end ${place}, and back, until the reader scrolls there`, async () => {
            await openAsync(latest, change === "rows taken out and added" ? Array.from({ length: 24 }, () => 20) : [480]);
            await revealAsync(what);
            const before = shown();

            await changeAsync(change, size);
            const near = shown();
            await changeAsync(change, full);
            const back = shown();
            await scrollToEndAsync();
            const isFollowing = created.componentInstance.positions.at(-1)?.isFollowing;

            expect([before, near, back, isFollowing]).toEqual([[120, false], [middle + clamped, false], [120, false], true]);
          });
        }

  function placeOf(id: string): number {
    return Math.round(rowOf(id).getBoundingClientRect().top - viewport.getBoundingClientRect().top);
  }

  async function clickAsync(id: string, height: number): Promise<void> {
    rowOf(id).click();
    created.componentInstance.source().replace(indexOf(id), [new HeldRow(id, height)]);
    await settledAsync("The feed with the row the reader resized");
  }

  for (const [latest, name] of [[VirtualListEdge.End, "newest row last"], [VirtualListEdge.Start, "newest row first"]] as const)
    for (const what of ["a row", "an offset into a row", "an element in a row", "a held element"])
      for (const side of ["above", "below"])
        for (const [change, size] of [["taller", 40], ["shorter", -20]] as const)
          it(`keeps ${what} where a click makes the row ${side} it ${change}, and once other rows change, in a feed with its ${name}`, async () => {
            await openAsync(latest, [480]);
            await revealAsync(what);
            const resized = isAtEnd === (side === "above") ? "far 29" : "near";
            const height = resized === "near" ? 40 : 60;
            const clickedAt = side === "above" ? 120 - height : 180;
            const places: (readonly [number, number])[] = [[placeOf(resized), placeOf("asked")]];

            await clickAsync(resized, height + size);
            places.push([placeOf(resized), placeOf("asked")]);
            // The end comes exactly to the view's, where a feed the reader clicked in follows again, and goes back.
            const ending = isAtEnd ? 80 - size : 80;
            for (const [id, next] of [["end 0", ending], ["end 0", 480], ["far 20", 100]] as const) {
              const source = created.componentInstance.source();
              source.replace(indexOf(id), [new HeldRow(id, next)]);
              await settledAsync("The feed with another row changed");
              places.push([placeOf(resized), placeOf("asked")]);
            }

            const left = side === "above" ? 120 + size : 120;
            expect(places).toEqual([[clickedAt, 120], [clickedAt, left], [clickedAt, left], [clickedAt, left], [clickedAt, left]]);
          });

  it("brings the asked row back to its place once a row the reader made shorter below it, which brought the end into view, is tall again", async () => {
    await openAsync(VirtualListEdge.End, [480]);
    await revealAsync("a row");

    await clickAsync("end 0", 20);
    const near = shown();
    await changeAsync("a row's own height", 480);

    expect([near, shown()]).toEqual([[180, false], [120, false]]);
  });
});
