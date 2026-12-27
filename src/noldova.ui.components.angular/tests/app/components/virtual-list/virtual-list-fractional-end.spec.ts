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
import { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { PixelRatioFixture } from "../../../fixtures/pixel-ratio.fixture";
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

// A long list of rows half a pixel past a whole one, as 13px text at a line height of 1.5 is, whose end falls between two pixels.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Messages" [style.height.px]="height()" [kind]="kind()" [latest]="latest()" [source]="source" [position]="position">
      <ng-template [nolVirtualRow]="source" let-item>
        <div class="message">{{ item }}</div>
      </ng-template>
    </nol-virtual-list>
  `,
  styles: "nol-virtual-list { width: 400px; height: 300px; } .message { box-sizing: border-box; height: 19.5px; overflow: hidden; }"
})
class FractionalLongHostComponent {
  public readonly kind = signal(VirtualListKind.Feed);
  public readonly latest = signal(VirtualListEdge.End);
  public readonly height = signal(300);
  public readonly position: VirtualListPosition = new VirtualListPosition(0, null, 0);
  public readonly source: ArrayVirtualListSource<string> = new ArrayVirtualListSource(Array.from({ length: 9_999 }, (_, t) => `m${t}`), t => t, 19.5);
}

// A history over a million pixels tall, as 10,000 long messages are, whose rows' heights are 64ths of a pixel and whose end falls between two pixels.
// Past 2^20px the browser keeps a length to an eighth of a pixel, so the space above or below the rows rendered lands up to a sixteenth away.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Messages" [kind]="kind()" [latest]="latest()" [source]="source" [position]="position" (positionChange)="positions.push($event)">
      <ng-template [nolVirtualRow]="source" let-item>
        <div class="message">{{ item }}</div>
      </ng-template>
    </nol-virtual-list>
  `,
  styles: "nol-virtual-list { width: 400px; height: 600px; --nol-virtual-list-slot-gap: 0px; } .message { box-sizing: border-box; height: 23.859375px; overflow: hidden; }"
})
class FractionalTallHostComponent {
  public readonly kind = signal(VirtualListKind.Feed);
  public readonly latest = signal(VirtualListEdge.End);
  public readonly position: VirtualListPosition = new VirtualListPosition(0, null, 0);
  public readonly source: ArrayVirtualListSource<string> = new ArrayVirtualListSource(Array.from({ length: 68_064 }, (_, t) => `m${t}`), t => t, 23.859375);
  public readonly positions: VirtualListPosition[] = [];
}

// A feed whose rows end on a line with a button taller than the line, whose margins hang it past the row's bottom, as a fold line's chevron does.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Replies" [kind]="kind" [latest]="latest" [source]="source">
      <ng-template [nolVirtualRow]="source" let-item>
        <p class="line">{{ item }}<button type="button" class="chevron">v</button></p>
      </ng-template>
    </nol-virtual-list>
  `,
  styles: `nol-virtual-list { width: 400px; height: 300px; --nol-virtual-list-slot-gap: 0px; }
    .line { display: flex; align-items: center; height: 16px; margin: 0; }
    .chevron { height: 24px; margin-block: -4px; padding: 0; }`
})
class HangingRowsHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly latest: VirtualListEdge = VirtualListEdge.End;
  public readonly source: ArrayVirtualListSource<string> = new ArrayVirtualListSource(Array.from({ length: 40 }, (_, t) => `r${t}`), t => t, 20);
}

class ListCase {
  public readonly name: string;
  public readonly kind: VirtualListKind;
  public readonly latest: VirtualListEdge;

  public constructor(name: string, kind: VirtualListKind, latest: VirtualListEdge) {
    this.name = name;
    this.kind = kind;
    this.latest = latest;
  }
}

class ViewCase {
  public readonly ratio: number;
  public readonly view: number;

  public constructor(ratio: number, view: number) {
    this.ratio = ratio;
    this.view = view;
  }
}

class TopSlot {
  public readonly row: number;
  public readonly offset: number;

  public constructor(row: number, offset: number) {
    this.row = row;
    this.offset = offset;
  }
}

describe("VirtualListComponent with rows a part of a pixel tall", () => {
  it("opens a following feed at the browser's end when its last row's button hangs past the row, so that part adds no scroll the feed leaves out", async () => {
    const created = TestBed.createComponent(HangingRowsHostComponent);
    created.autoDetectChanges();
    await created.whenStable();
    const viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
    await LayoutSettleFixture.settledAsync("The opened feed", () => `${viewport.scrollTop} ${viewport.scrollHeight}`, () => RenderedFrameFixture.nextAsync());
    const rows = DomFixture.one(viewport, ".nol-virtual-list-rows");
    const chevron = DomFixture.one(viewport, "[data-nol-row=\"39\"] .chevron");

    expect([chevron.getBoundingClientRect().bottom - rows.getBoundingClientRect().bottom > 3, viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop])
      .toEqual([true, 0]);
  });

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

  it("moves no row in view of a feed at its end by a part of a pixel when a row above the view grows by one", async () => {
    const created = TestBed.createComponent(FractionalRowsHostComponent);
    created.componentInstance.source.insert(0, Array.from({ length: 200 }, (_, t) => `older ${t}`));
    created.autoDetectChanges();
    await created.whenStable();
    const viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
    const settledAsync = (what: string): Promise<void> => LayoutSettleFixture.settledAsync(what,
      () => `${viewport.scrollTop} ${viewport.scrollHeight}`, () => RenderedFrameFixture.nextAsync());
    const lastTop = (): number => DomFixture.one(viewport, "[data-nol-row=\"221\"]").getBoundingClientRect().top - viewport.getBoundingClientRect().top;
    await settledAsync("The opened feed");
    const above = DomFixture.all(viewport, ".reply").filter(t => t.getBoundingClientRect().bottom < viewport.getBoundingClientRect().top).slice(-1);
    const places = [lastTop()];
    const height = viewport.scrollHeight;
    for (const grown of ["47.1px", "57.4px"]) {
      above.forEach(t => { t.style.height = grown; });
      await settledAsync(`The feed with a row above the view ${grown} high`);
      places.push(lastTop());
    }

    expect([viewport.scrollHeight - height > 15, viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop]).toEqual([true, 0]);
    expect(places.map(t => Math.abs(t - (places[0] ?? 0)) < 1 / 32)).toEqual([true, true, true]);
  });

  const lists = [new ListCase("a feed whose latest end is its end", VirtualListKind.Feed, VirtualListEdge.End),
    new ListCase("a feed whose latest end is its start", VirtualListKind.Feed, VirtualListEdge.Start), new ListCase("an options list", VirtualListKind.Options, VirtualListEdge.End)];
  const views = [new ViewCase(1, 300), new ViewCase(1, 300.4), new ViewCase(1.5, 300.4), new ViewCase(2, 300.4)];
  for (const { name, kind, latest } of lists)
    for (const { ratio, view } of views)
      it(`ends a scrollbar thumb's drag to the end of ${name} at the browser's end, moving nothing in view on release, though its rows' height falls between two pixels, at a device pixel ratio of ${ratio} in a ${view}px view`, async () => {
        await PixelRatioFixture.emulateAsync(ratio);
        const created = TestBed.createComponent(FractionalLongHostComponent);
        created.componentInstance.kind.set(kind);
        created.componentInstance.latest.set(latest);
        created.componentInstance.height.set(view);
        created.autoDetectChanges();
        await created.whenStable();
        const viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
        const settledAsync = (what: string): Promise<void> => LayoutSettleFixture.settledAsync(what,
          () => `${viewport.scrollTop} ${viewport.scrollHeight} ${[...viewport.querySelectorAll("[data-nol-row]")].map(t => t.getAttribute("data-nol-row")).join(",")}`,
          async () => {
            await RenderedFrameFixture.nextAsync();
            await created.whenStable();
          });
        const slotAtTop = (): TopSlot => {
          const top = viewport.getBoundingClientRect().top;
          const slot = [...viewport.querySelectorAll<HTMLElement>(".nol-virtual-list-slot")].find(t => t.getBoundingClientRect().top <= top && t.getBoundingClientRect().bottom > top);
          return Object.isUndefined(slot) ? new TopSlot(-1, 0) : new TopSlot(Number(slot.getAttribute("data-nol-row")), slot.getBoundingClientRect().top - top);
        };
        await settledAsync("The opened list");
        const box = viewport.getBoundingClientRect();
        const gutter = viewport.clientLeft > 0 ? box.left + viewport.clientLeft / 2 : box.left + (viewport.clientWidth + box.width) / 2;
        viewport.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: gutter, clientY: box.top + 8, button: 0, buttons: 1 }));
        viewport.dispatchEvent(new Event("scroll"));
        for (const share of [0.5, 1]) {
          viewport.scrollTop = Math.round((viewport.scrollHeight - viewport.clientHeight) * share);
          await settledAsync(`The list held at ${share * 100}% of its scrollbar`);
        }
        const held = slotAtTop();

        document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
        await settledAsync("The released list");
        const released = slotAtTop();

        expect([viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop, released.row]).toEqual([0, held.row]);
        AppearanceFixture.expectPixels(released.offset, held.offset);
      });

  for (const { name, kind, latest } of lists)
    it(`keeps ${name} over a million pixels tall at its rows' height, rounded, from its start through a scrollbar thumb's drag to its end, with every row where the list puts it, and rests at the browser's end on release, moving nothing in view, its last row's bottom half a pixel above the view's bottom`, async () => {
      const created = TestBed.createComponent(FractionalTallHostComponent);
      created.componentInstance.kind.set(kind);
      created.componentInstance.latest.set(latest);
      created.autoDetectChanges();
      await created.whenStable();
      const { positions } = created.componentInstance;
      const viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
      const rows = DomFixture.one(viewport, ".nol-virtual-list-rows");
      const settledAsync = (what: string): Promise<void> => LayoutSettleFixture.settledAsync(what,
        () => `${viewport.scrollTop} ${viewport.scrollHeight} ${[...viewport.querySelectorAll("[data-nol-row]")].map(t => t.getAttribute("data-nol-row")).join(",")}`,
        async () => {
          await RenderedFrameFixture.nextAsync();
          await created.whenStable();
        });
      const slotAtTop = (): TopSlot => {
        const top = viewport.getBoundingClientRect().top;
        const slot = [...viewport.querySelectorAll<HTMLElement>(".nol-virtual-list-slot")].find(t => t.getBoundingClientRect().top <= top && t.getBoundingClientRect().bottom > top);
        return Object.isUndefined(slot) ? new TopSlot(-1, 0) : new TopSlot(Number(slot.getAttribute("data-nol-row")), slot.getBoundingClientRect().top - top);
      };
      // The row at the view's top against the place the list last told, its row and the distance into it, or the start before it told one.
      const readings: string[] = [];
      const read = (): void => {
        const told = positions.at(-1) ?? new VirtualListPosition(0, null, 0);
        const shown = slotAtTop();
        readings.push(`${viewport.scrollHeight} ${rows.classList.contains("nol-virtual-list-rows-held")} ${shown.row - told.index} ${Math.abs(shown.offset + told.distance) < 1 / 32}`);
      };
      await settledAsync("The opened list");
      read();
      // The browser's end, which a script's scroll to the end reaches at once, before the list renders the rows there; the script then scrolls back.
      viewport.scrollTop = viewport.scrollHeight;
      const end = viewport.scrollTop;
      viewport.scrollTop = 0;
      await settledAsync("The list scrolled back to its start");
      const box = viewport.getBoundingClientRect();
      const gutter = viewport.clientLeft > 0 ? box.left + viewport.clientLeft / 2 : box.left + (viewport.clientWidth + box.width) / 2;
      viewport.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: gutter, clientY: box.top + 8, button: 0, buttons: 1 }));
      viewport.dispatchEvent(new Event("scroll"));
      await settledAsync("The list held at its start");
      read();
      for (const share of [0.5, 1]) {
        viewport.scrollTop = Math.round((viewport.scrollHeight - viewport.clientHeight) * share);
        await settledAsync(`The list held at ${share * 100}% of its scrollbar`);
        read();
      }
      const held = slotAtTop();

      document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
      await settledAsync("The released list");
      const released = slotAtTop();
      const last = DomFixture.one(viewport, "[data-nol-row=\"68063\"]").getBoundingClientRect().bottom - viewport.getBoundingClientRect().bottom;

      expect([end, ...readings]).toEqual([1_623_365, "1623965 false 0 true", "1623965 false 0 true", "1623965 true 0 true", "1623965 true 0 true"]);
      expect([viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop, rows.classList.contains("nol-virtual-list-rows-held"), released.row]).toEqual([0, false, held.row]);
      AppearanceFixture.expectPixels(released.offset, held.offset);
      AppearanceFixture.expectPixels(last, -0.5);
    });
});
