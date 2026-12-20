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
import { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
import { VirtualListSource } from "../../../../src/app/models/virtual-list-source";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

// Rows read in pages. A page that holds a refused row fails, and one that holds an awaited row waits for `answer`.
class PagedRowsSource extends VirtualListSource<string> {
  private readonly rows: string[];
  private waiting: (() => void)[] = [];

  public readonly refused: Set<string> = new Set();
  public readonly awaited: Set<string> = new Set();
  public readonly known: Set<string> = new Set();

  public constructor(rows: readonly string[]) {
    super(rows.length, 60);
    this.rows = [...rows];
  }

  public async readAsync(start: number, end: number): Promise<readonly string[]> {
    const read = this.rows.slice(start, end);
    if (read.some(t => this.awaited.has(t)))
      await new Promise<void>(resolve => this.waiting.push(resolve));
    if (read.some(t => this.refused.has(t)))
      throw new Error("The store went away.");
    return read;
  }

  public keyOf(item: string): string {
    return item;
  }

  public override knownAt(index: number): string | undefined {
    const row = this.rows[index];
    return row !== undefined && this.known.has(row) ? row : undefined;
  }

  public answer(): void {
    this.awaited.clear();
    for (const resolve of this.waiting)
      resolve();
    this.waiting = [];
  }

  public remove(at: number, count: number): readonly string[] {
    const removed = this.rows.splice(at, count);
    this.reportRemoved(at, count);
    return removed;
  }

  public insert(at: number, rows: readonly string[]): void {
    this.rows.splice(at, 0, ...rows);
    this.reportInserted(at, rows.length);
  }
}

@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Rows" [kind]="kind" [latest]="latest()" [source]="source()" [position]="position()">
      <ng-template [nolVirtualRow]="source()" let-item><div class="row" [attr.data-row]="item"></div></ng-template>
    </nol-virtual-list>
  `,
  styles: `
    nol-virtual-list { width: 400px; height: 300px; }
    .row { height: 60px; }
  `
})
class OwnRowPlacementHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly latest = signal(VirtualListEdge.End);
  public readonly position = signal<VirtualListPosition | null>(null);
  public readonly source = signal(new PagedRowsSource([]));
  public readonly list = viewChild.required<VirtualListComponent<string>>(VirtualListComponent);
}

// 200 rows of 60px in a 300px view, read in pages of 50. The rows are named from the far end to the newest, in both directions, and the asked row stands
// in the view's middle, with two rows in view on each side. The view is 60px from the newest end when three rows come after the asked one.
describe("VirtualListComponent ending a placement on its own row", () => {
  const ways = ["a row", "a part of a row", "a saved position"] as const;
  let created: ComponentFixture<OwnRowPlacementHostComponent>;
  let viewport: HTMLElement;
  let source: PagedRowsSource;
  let isAtEnd: boolean;

  // What the list counts as its place: whether it still looks for a feed's end there, and whether it follows that end.
  function stateOf(): { isPlacing: boolean; isFollowing: () => boolean } {
    return created.componentInstance.list() as unknown as { isPlacing: boolean; isFollowing: () => boolean };
  }

  function isFollowing(): boolean {
    return stateOf().isFollowing();
  }

  function distance(): number {
    return isAtEnd ? viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop : viewport.scrollTop;
  }

  async function settledAsync(what: string): Promise<void> {
    await LayoutSettleFixture.settledAsync(what, () => `${viewport.scrollTop} ${viewport.scrollHeight} ${viewport.clientHeight}`, async () => {
      await RenderedFrameFixture.nextAsync();
      await created.whenStable();
    });
    const isSettled = created.componentInstance.list().isSettled();
    expect([what, isSettled && distance() > 120 && stateOf().isPlacing]).toEqual([what, false]);
  }

  // Opens the feed with the numbered row asked for, by a reveal from a place far from the end, so the feed doesn't follow before it.
  // The part is the line across the row's middle.
  async function openAsync(latest: VirtualListEdge, way: string, asked: number, prepare: () => void): Promise<void> {
    isAtEnd = latest === VirtualListEdge.End;
    const rows = Array.from({ length: 200 }, (_, t) => `row ${t}`);
    source = new PagedRowsSource(isAtEnd ? rows : rows.toReversed());
    prepare();
    const index = isAtEnd ? asked : 199 - asked;
    created = TestBed.createComponent(OwnRowPlacementHostComponent);
    const host = created.componentInstance;
    host.latest.set(latest);
    host.source.set(source);
    host.position.set(new VirtualListPosition(way === "a saved position" ? index : 100, null, -120));
    created.autoDetectChanges();
    await created.whenStable();
    viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
    if (way !== "a saved position") {
      await settledAsync("The far place");
      host.list().reveal(index, VirtualListAlign.Center, way === "a row" ? null : 30);
    }
    await settledAsync("The asked row");
  }

  function placeOf(asked: number): number {
    return Math.round(DomFixture.one(viewport, `[data-row="row ${asked}"]`).getBoundingClientRect().top - viewport.getBoundingClientRect().top);
  }

  // Takes out every row past the third after the asked one, which brings the newest end 60px away, and brings them back.
  async function endComesAndGoesAsync(asked: number): Promise<readonly (number | boolean)[]> {
    const count = 196 - asked;
    const removed = source.remove(isAtEnd ? asked + 4 : 0, count);
    await settledAsync("The end in reach");
    const near = [placeOf(asked), isFollowing()];
    source.insert(isAtEnd ? asked + 4 : 0, removed);
    await settledAsync("The end away again");
    return [...near, placeOf(asked), isFollowing()];
  }

  async function retryAsync(): Promise<void> {
    source.refused.clear();
    DomFixture.one(DomFixture.host(created), ".nol-virtual-list-failure button").click();
    await settledAsync("The page read again");
  }

  for (const [latest, name] of [[VirtualListEdge.End, "newest row last"], [VirtualListEdge.Start, "newest row first"]] as const)
    for (const way of ways) {
      it(`keeps ${way} in a feed with its ${name} as the end comes into reach and goes away beside a page that failed`, async () => {
        await openAsync(latest, way, 50, () => source.refused.add("row 49"));
        const place = placeOf(50);
        const isFailed = DomFixture.host(created).querySelector(".nol-virtual-list-failure") !== null;

        expect([isFailed, place, isFollowing(), ...await endComesAndGoesAsync(50)]).toEqual([true, 120, false, 120, false, 120, false]);
      });

      it(`keeps ${way} in a feed with its ${name} as the end comes into reach and goes away once Retry has read the failed page beside it`, async () => {
        await openAsync(latest, way, 50, () => source.refused.add("row 49"));

        await retryAsync();

        expect([placeOf(50), isFollowing(), ...await endComesAndGoesAsync(50)]).toEqual([120, false, 120, false, 120, false]);
      });

      for (const [isRefused, landing] of [[false, "loads late"], [true, "has failed and then loads"]] as const)
        it(`follows from ${way} near a feed's end, with its ${name}, once the end's page ${landing}`, async () => {
          await openAsync(latest, way, 196, () => {
            for (let row = 190; row < 198; row++)
              source.known.add(`row ${row}`);
            (isRefused ? source.refused : source.awaited).add("row 199");
          });
          const early = isFollowing();

          if (isRefused)
            await retryAsync();
          else {
            source.answer();
            await settledAsync("The end's page");
          }
          const landed = isFollowing();
          source.insert(isAtEnd ? 200 : 0, ["row 200"]);
          await settledAsync("The next row");

          expect([early, landed, isFollowing(), Math.round(distance())]).toEqual([false, true, true, 0]);
        });
    }

  it("holds a saved position whose own row's read failed as the end comes into reach and goes away", async () => {
    await openAsync(VirtualListEdge.End, "a saved position", 49, () => source.refused.add("row 49"));
    const top = viewport.scrollTop;

    const removed = source.remove(53, 147);
    await settledAsync("The end in reach");
    source.insert(53, removed);
    await settledAsync("The end away again");

    expect([isFollowing(), Math.round(viewport.scrollTop - top)]).toEqual([false, 0]);
  });
});
