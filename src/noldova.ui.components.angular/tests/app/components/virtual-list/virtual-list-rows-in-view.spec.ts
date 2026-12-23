/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal, viewChild } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import type { MockInstance } from "vitest";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListAlign } from "../../../../src/app/enums/virtual-list-align";
import { VirtualListEdge } from "../../../../src/app/enums/virtual-list-edge";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

// A chat's feed of rows 60 px high unless a test sets another height, the last of each group of messages, whose others are hidden, and one row that can be opened to 12,000 px.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Messages" [kind]="kind" [latest]="latest()" [readAhead]="8000" [source]="source()">
      <ng-template [nolVirtualRow]="source()" [nolVirtualRowHidden]="isHidden" let-item>
        <div class="message" [style.height.px]="item === opened() ? 12000 : rowHeight">{{ draw(item) }}</div>
      </ng-template>
    </nol-virtual-list>
  `,
  styles: "nol-virtual-list { width: 400px; height: 600px; } .message { box-sizing: border-box; overflow: hidden; }"
})
class GroupedFeedHostComponent {
  public readonly list = viewChild.required<VirtualListComponent<number>>(VirtualListComponent);
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly latest = signal<VirtualListEdge>(VirtualListEdge.End);
  public readonly opened = signal<number | null>(null);
  public readonly source = signal<ArrayVirtualListSource<number>>(new ArrayVirtualListSource<number>([], t => String(t), 160));
  public readonly drawn: Set<number> = new Set();
  public groupSize: number = 25;
  public rowHeight: number = 60;
  public readonly isHidden = (item: number): boolean => item % this.groupSize !== this.groupSize - 1;

  public draw(item: number): number {
    this.drawn.add(item);
    return item;
  }
}

describe("VirtualListComponent's rows in view, among thousands of hidden rows", () => {
  let fixture: ComponentFixture<GroupedFeedHostComponent>;
  let warn: MockInstance<typeof console.warn>;

  beforeEach(() => {
    warn = vi.spyOn(console, "warn");
  });

  afterEach(() => vi.restoreAllMocks());

  function root(): HTMLElement {
    const element: unknown = fixture.nativeElement;
    if (!(element instanceof HTMLElement))
      throw new Error("The feed's host is not an element.");
    return element;
  }

  // How many rows that take space the feed has drawn since it opened, also those it let go again.
  function drawnCount(): number {
    const { drawn, isHidden } = fixture.componentInstance;
    return [...drawn].filter(t => !isHidden(t)).length;
  }

  // The rows that take space in the view: each one's index, or "empty" and its index when it draws nothing.
  function shown(): string[] {
    const view = root().querySelector(".nol-virtual-list-viewport")?.getBoundingClientRect() ?? new DOMRect();
    return [...root().querySelectorAll<HTMLElement>(".nol-virtual-list-slot")]
      .filter(t => {
        const box = t.getBoundingClientRect();
        return box.height > 0 && box.bottom > view.top + 0.5 && box.top < view.bottom - 0.5;
      })
      .map(t => `${Object.isNull(t.querySelector(".message")) ? "empty " : String.empty}${t.dataset["nolRow"]}`);
  }

  async function settleAsync(): Promise<void> {
    await LayoutSettleFixture.settledAsync("The feed's rows in view", () => shown().join(" "), async () => {
      await RenderedFrameFixture.nextAsync();
      await RenderedFrameFixture.nextAsync();
      await fixture.whenStable();
    });
  }

  async function openAsync(count: number, latest: VirtualListEdge = VirtualListEdge.End, opened: number | null = null, groupSize: number = 25, rowHeight: number = 60): Promise<void> {
    fixture = TestBed.createComponent(GroupedFeedHostComponent);
    fixture.componentInstance.groupSize = groupSize;
    fixture.componentInstance.rowHeight = rowHeight;
    fixture.componentInstance.latest.set(latest);
    fixture.componentInstance.opened.set(opened);
    fixture.componentInstance.source.set(new ArrayVirtualListSource<number>(Array.from({ length: count }, (_, t) => t), t => String(t), 160));
    await settleAsync();
  }

  for (const count of [1325, 2150, 5000]) {
    it(`draws every row in view when a feed of ${count} rows opens at its end`, async () => {
      await openAsync(count);

      expect([shown().filter(t => t.startsWith("empty")), shown().length >= 9, shown().at(-1)]).toEqual([[], true, String(count - 1)]);
    });

    it(`draws every row in view when a feed of ${count} rows opens at its start`, async () => {
      await openAsync(count, VirtualListEdge.Start);

      expect([shown().filter(t => t.startsWith("empty")), shown().length >= 9, shown()[0]]).toEqual([[], true, "24"]);
      expect(warn).not.toHaveBeenCalled();
    });
  }

  for (const latest of [VirtualListEdge.End, VirtualListEdge.Start])
    it(`measures a feed whose rows stand in groups of 150 within one frame's passes when it opens at its ${latest}`, async () => {
      await openAsync(3000, latest, null, 150);

      expect([shown().filter(t => t.startsWith("empty")), shown().length >= 9]).toEqual([[], true]);
      expect(warn).not.toHaveBeenCalled();
    });

  // The view and the 600 px drawn past it hold 6 rows of 200 px.
  it("draws only the shown rows its reach holds when a feed that shows one row in 5 opens at its start", async () => {
    await openAsync(3000, VirtualListEdge.Start, null, 5, 200);

    expect(drawnCount()).toBeGreaterThanOrEqual(6);
    expect(drawnCount()).toBeLessThanOrEqual(8);
  });

  it("draws only the shown rows a scroll of 100 px brings into its reach in a feed that shows one row in 25", async () => {
    await openAsync(3000, VirtualListEdge.Start);
    const viewport = root().querySelector(".nol-virtual-list-viewport") ?? root();
    const opened = drawnCount();

    viewport.dispatchEvent(new WheelEvent("wheel"));
    viewport.scrollTop += 100;
    await settleAsync();

    expect(viewport.scrollTop).toBe(100);
    expect(drawnCount() - opened).toBeGreaterThanOrEqual(1);
    expect(drawnCount() - opened).toBeLessThanOrEqual(3);
  });

  it("draws every row in view when a row away from the middle of the feed is revealed", async () => {
    await openAsync(2150);

    fixture.componentInstance.list().reveal(524, VirtualListAlign.Start);
    await settleAsync();

    expect([shown().filter(t => t.startsWith("empty")), shown().length >= 9, shown()[0]]).toEqual([[], true, "524"]);
  });

  it("draws every row in view once a row taller than the rows read ahead closes", async () => {
    await openAsync(2150, VirtualListEdge.End, 2149);
    const open = shown();

    fixture.componentInstance.opened.set(null);
    await settleAsync();

    expect([open, shown().filter(t => t.startsWith("empty")), shown().length >= 9, shown().at(-1)]).toEqual([["2149"], [], true, "2149"]);
  });
});
