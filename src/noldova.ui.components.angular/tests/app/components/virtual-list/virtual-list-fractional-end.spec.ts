/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListEdge } from "../../../../src/app/enums/virtual-list-edge";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import type { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

// A reply history whose rows are a part of a pixel tall, as text lines at a scaled font are, so its end falls between two pixels.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Replies" [kind]="kind" [latest]="latest" [source]="source" (positionChange)="positions.push($event)">
      <ng-template [nolVirtualRow]="source" let-item>
        <div class="reply">{{ item }}</div>
      </ng-template>
    </nol-virtual-list>
  `,
  styles: "nol-virtual-list { width: 400px; height: 300px; } .reply { box-sizing: border-box; height: 36.796875px; overflow: hidden; }"
})
class FractionalRowsHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly latest: VirtualListEdge = VirtualListEdge.End;
  public readonly source: ArrayVirtualListSource<string> = new ArrayVirtualListSource(Array.from({ length: 22 }, (_, t) => `r${t + 8}`), t => t, 60);
  public readonly positions: VirtualListPosition[] = [];
}

describe("VirtualListComponent with rows a part of a pixel tall", () => {
  it("opens a following feed at the browser's end, and keeps it there as older rows load above, so its last row is never cut by a part of a pixel", async () => {
    const created = TestBed.createComponent(FractionalRowsHostComponent);
    created.autoDetectChanges();
    await created.whenStable();
    const viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
    const settledAsync = (what: string): Promise<void> => LayoutSettleFixture.settledAsync(what,
      () => `${viewport.scrollTop} ${viewport.scrollHeight} ${[...viewport.querySelectorAll("[data-nol-row]")].map(t => t.getAttribute("data-nol-row")).join(",")}`,
      () => RenderedFrameFixture.nextAsync());
    await settledAsync("The opened feed");
    const gaps = [viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop];
    for (let page = 4; page > 0; page--) {
      created.componentInstance.source.insert(0, [`r${page * 2 - 2}`, `r${page * 2 - 1}`]);
      await settledAsync(`The feed with page ${page} loaded above`);
      gaps.push(viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop);
    }

    expect(gaps).toEqual([0, 0, 0, 0, 0]);
  });

  it("keeps a following feed at its end, telling each place once, when a scroll reaches its last row's new end before the list has measured that row grow", async () => {
    const created = TestBed.createComponent(FractionalRowsHostComponent);
    created.autoDetectChanges();
    await created.whenStable();
    const viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
    const settledAsync = (what: string): Promise<void> => LayoutSettleFixture.settledAsync(what,
      () => `${viewport.scrollTop} ${viewport.scrollHeight}`, () => RenderedFrameFixture.nextAsync());
    await settledAsync("The opened feed");
    const told = created.componentInstance.positions.length;
    const last = DomFixture.one(viewport, "[data-nol-row=\"21\"] .reply");
    last.style.height = "60px";
    viewport.scrollTop = viewport.scrollHeight;
    const reached = viewport.scrollTop;
    await settledAsync("The feed whose last row grew");
    const grown = [viewport.scrollTop - reached, viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop];
    created.componentInstance.source.insert(22, ["r30"]);
    await settledAsync("The feed with a reply added");
    const places = created.componentInstance.positions.slice(told).map(t => `${t.index} ${t.distance} ${t.isFollowing}`);

    expect([grown, viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop, places.length > 0, places.filter((t, index) => t === places[index - 1])])
      .toEqual([[0, 0], 0, true, []]);
  });
});
