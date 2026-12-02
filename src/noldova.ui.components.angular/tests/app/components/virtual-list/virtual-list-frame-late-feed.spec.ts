/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListEdge } from "../../../../src/app/enums/virtual-list-edge";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

// A source that answers each read a frame late, as a reply history's store does.
class FrameLateSource extends ArrayVirtualListSource<number> {
  public override async readAsync(start: number, end: number): Promise<readonly number[]> {
    const items = await super.readAsync(start, end);
    await RenderedFrameFixture.animationFramesAsync(1);
    return items;
  }
}

// A reply history whose host lets the list's view grow with its rows.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Replies" [kind]="kind" [latest]="latest" [source]="source">
      <ng-template [nolVirtualRow]="source" let-item>
        <div class="reply" [style.height.px]="heights().get(item) ?? 40">{{ item }}</div>
      </ng-template>
    </nol-virtual-list>
  `,
  styles: "nol-virtual-list { display: block; width: 400px; height: 300px; } .reply { box-sizing: border-box; overflow: hidden; }"
})
class ReplyHistoryHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly latest: VirtualListEdge = VirtualListEdge.End;
  public readonly source: FrameLateSource = new FrameLateSource(Array.from({ length: 20 }, (_, t) => t), t => String(t), 60);
  public readonly heights = signal<ReadonlyMap<number, number>>(new Map());

  public grow(items: readonly number[], height: number): void {
    const next = new Map(this.heights());
    for (const item of items)
      next.set(item, height);
    this.heights.set(next);
  }
}

describe("VirtualListComponent fed by a source that answers a frame late", () => {
  it("takes a row added at the end of a following feed whose view grows with its rows, and its growth a frame later, with no ResizeObserver loop error, keeping its end", async () => {
    const loops: string[] = [];
    const listen = (event: ErrorEvent): void => {
      if (event.message.includes("ResizeObserver loop"))
        loops.push(event.message);
    };
    window.addEventListener("error", listen);
    try {
      const created = TestBed.createComponent(ReplyHistoryHostComponent);
      created.autoDetectChanges();
      await created.whenStable();
      const host = created.componentInstance;
      const viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
      const rows = (): Element[] => [...viewport.querySelectorAll("[data-nol-row]")];
      // The source answers a frame late, so a pass is two rendered frames: a read asked in one is answered and rendered in the next.
      const settledAsync = (what: string): Promise<void> => LayoutSettleFixture.settledAsync(what,
        () => `${viewport.scrollTop} ${viewport.scrollHeight} ${rows().map(t => `${t.getAttribute("data-nol-row")}:${t.getBoundingClientRect().height}`).join(",")}`,
        async () => {
          await RenderedFrameFixture.nextAsync();
          await RenderedFrameFixture.nextAsync();
        });
      await settledAsync("The opened reply history");

      host.grow([16, 17, 18, 19], 140);
      await settledAsync("The reply history with its last rows grown");
      host.source.insert(20, [20]);
      await RenderedFrameFixture.animationFramesAsync(1);
      host.grow([20], 160);
      await RenderedFrameFixture.animationFramesAsync(1);
      host.source.insert(21, [21]);
      host.grow([21], 200);
      await settledAsync("The reply history with its new rows");
      const last = rows().at(-1);

      expect([loops, last?.getAttribute("data-nol-row"), viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight < 1]).toEqual([[], "21", true]);
    } finally {
      window.removeEventListener("error", listen);
    }
  });
});
