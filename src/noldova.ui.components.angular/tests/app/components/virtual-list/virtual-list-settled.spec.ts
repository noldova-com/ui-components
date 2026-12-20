/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, Injector, type WritableSignal, signal, viewChild } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListAlign } from "../../../../src/app/enums/virtual-list-align";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { DocumentTokens } from "../../../../src/app/models/document-tokens";
import type { VirtualListSource } from "../../../../src/app/models/virtual-list-source";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { HeldImageLoadsFixture } from "../../../fixtures/held-image-loads.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";
import { VirtualListSettledFixture } from "../../../fixtures/virtual-list-settled.fixture";
import { VirtualListSourceFixture } from "../../../fixtures/virtual-list-source.fixture";

// A feed whose rows are taller than the source's estimate, each by its own amount, so its first measures move them.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Replies" [kind]="kind()" [selected]="selected()" [source]="source()">
      <ng-template [nolVirtualRow]="source()" let-item>
        <div class="reply" [style.height.px]="heights().get(item) ?? 30 + item.length * 3">{{ item }}@if (item.startsWith("picture")) {<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">}</div>
      </ng-template>
    </nol-virtual-list>
  `,
  styles: "nol-virtual-list { width: 400px; height: 300px; } .reply { box-sizing: border-box; overflow: hidden; }"
})
class SettledFeedHostComponent {
  public readonly kind: WritableSignal<VirtualListKind> = signal(VirtualListKind.Feed);
  public readonly selected: WritableSignal<number | null> = signal(null);
  public readonly source: WritableSignal<VirtualListSource<string>> = signal(new ArrayVirtualListSource(Array.from({ length: 40 }, (_, t) => `reply ${t}`), t => t, 20));
  public readonly heights: WritableSignal<ReadonlyMap<string, number>> = signal(new Map());
  public readonly list = viewChild.required<VirtualListComponent<string>>(VirtualListComponent);
}

describe("VirtualListComponent's isSettled", () => {
  let created: ComponentFixture<SettledFeedHostComponent>;
  let host: SettledFeedHostComponent;
  let injector: Injector;

  const viewport = (): HTMLElement => DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
  const shape = (): string => {
    const top = viewport().getBoundingClientRect().top;
    return `${viewport().scrollTop} ${viewport().scrollHeight} ${[...viewport().querySelectorAll("[data-nol-row]")]
      .map(t => `${t.getAttribute("data-nol-row")}:${Math.round(t.getBoundingClientRect().top - top)}:${t.getBoundingClientRect().height}`).join(",")}`;
  };
  // The layout once it has stopped moving, read over frames to compare with what the list showed when it said it settled.
  const stillAsync = async (what: string): Promise<string> => {
    await LayoutSettleFixture.settledAsync(what, shape, () => RenderedFrameFixture.nextAsync());
    return shape();
  };
  const settledAsync = (): Promise<void> => VirtualListSettledFixture.untilAsync(host.list(), true, injector);

  async function renderAsync(source?: VirtualListSource<string>, kind: VirtualListKind = VirtualListKind.Feed): Promise<void> {
    created = TestBed.createComponent(SettledFeedHostComponent);
    host = created.componentInstance;
    injector = TestBed.inject(Injector);
    host.kind.set(kind);
    if (!Object.isUndefined(source))
      host.source.set(source);
    created.autoDetectChanges();
    await created.whenStable();
  }

  it("is unsettled before the list measures its first rows, and settles once they are measured and placed, after which nothing moves", async () => {
    created = TestBed.createComponent(SettledFeedHostComponent);
    host = created.componentInstance;
    injector = TestBed.inject(Injector);
    created.detectChanges();
    const first = host.list().isSettled();

    created.autoDetectChanges();
    await settledAsync();
    const settled = shape();

    expect([first, settled]).toEqual([false, await stillAsync("The opened feed")]);
  });

  it("turns unsettled when a row in view grows, and settles again with the rows placed around its new height", async () => {
    await renderAsync();
    await settledAsync();
    const values = VirtualListSettledFixture.record(host.list(), injector);
    const before = shape();

    host.heights.set(new Map([["reply 38", 140]]));
    await VirtualListSettledFixture.untilAsync(host.list(), false, injector);
    await settledAsync();
    const settled = shape();

    expect([values, settled !== before, settled]).toEqual([[true, false, true], true, await stillAsync("The feed with a grown row")]);
  });

  it("turns unsettled when rows are added, and settles again with them measured and placed", async () => {
    await renderAsync();
    await settledAsync();
    const values = VirtualListSettledFixture.record(host.list(), injector);
    const source = host.source();
    if (!(source instanceof ArrayVirtualListSource))
      throw new Error("The feed's source isn't an array source.");

    source.insert(40, ["reply 40, the longest", "reply 41, longer still"]);
    await VirtualListSettledFixture.untilAsync(host.list(), false, injector);
    await settledAsync();
    const settled = shape();

    expect([values, settled.includes("41:"), settled]).toEqual([[true, false, true], true, await stillAsync("The feed with rows added")]);
  });

  it("turns unsettled when an app reveals a far row, and settles with that row placed where the reveal put it", async () => {
    await renderAsync();
    await settledAsync();

    host.list().reveal(3, VirtualListAlign.Start);
    await VirtualListSettledFixture.untilAsync(host.list(), false, injector);
    await settledAsync();
    const settled = shape();
    const row = DomFixture.one(viewport(), "[data-nol-row=\"3\"]");

    expect([Math.round(row.getBoundingClientRect().top - viewport().getBoundingClientRect().top), settled]).toEqual([0, await stillAsync("The revealed feed")]);
  });

  it("stays unsettled while a row in view waits for its read, and settles once the read's rows are measured and placed", async () => {
    const source = new VirtualListSourceFixture(200, 30);
    await renderAsync(source);
    await stillAsync("The feed waiting for its first read");
    const waiting = host.list().isSettled();

    await VirtualListSettledFixture.answerUntilSettledAsync(host.list(), source, injector);
    const settled = shape();

    expect([waiting, settled]).toEqual([false, await stillAsync("The feed with its rows read")]);
  });

  it("settles without the unread row an options list keeps for the Tab key outside its view, and waits for that row once the focus comes to it", async () => {
    const source = new VirtualListSourceFixture(200, 30);
    await renderAsync(source, VirtualListKind.Options);
    host.selected.set(150);
    await stillAsync("The list waiting for its first read");
    await VirtualListSettledFixture.answerUntilSettledAsync(host.list(), source, injector);
    const option = (): HTMLElement => DomFixture.one(viewport(), "[data-nol-row=\"150\"] [role=option]");
    const unread = [host.list().isSettled(), option().textContent?.trim()];

    option().focus({ preventScroll: true });
    await RenderedFrameFixture.nextAsync();
    const focused = host.list().isSettled();
    await stillAsync("The list waiting for its focused row");
    const waiting = [focused, host.list().isSettled(), source.describeReads().at(-1)];
    await VirtualListSettledFixture.answerUntilSettledAsync(host.list(), source, injector);

    expect([unread, waiting, option().textContent?.trim()]).toEqual([[true, ""], [false, false, "150-200"], "item 150"]);
  });

  it("settles on a read that failed, with nothing left to place", async () => {
    const source = new VirtualListSourceFixture(200, 30);
    await renderAsync(source);
    await stillAsync("The feed waiting for its first read");

    const waiting = host.list().isSettled();
    for (const read of source.reads.filter(t => !t.isSettled))
      await read.refuseAsync(new Error("The read failed."));
    await settledAsync();

    expect([waiting, shape(), DomFixture.host(created).textContent?.includes("These items couldn't load.")])
      .toEqual([false, await stillAsync("The feed whose read failed"), true]);
  });

  it("stays unsettled while a row's image decodes, and settles once it is decoded and its row measured", async () => {
    const images = new HeldImageLoadsFixture(false);
    TestBed.overrideProvider(DocumentTokens.imageLoads, { useValue: images });
    await renderAsync(new ArrayVirtualListSource(["reply 0", "picture 1", "reply 2"], t => t, 20));
    await stillAsync("The feed whose image decodes");
    const decoding = [host.list().isSettled(), images.decodes];

    images.finish();
    await settledAsync();

    expect([decoding, shape()]).toEqual([[false, 1], await stillAsync("The feed with its image decoded")]);
  });
});
