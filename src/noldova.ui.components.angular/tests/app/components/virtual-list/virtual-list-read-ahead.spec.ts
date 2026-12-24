/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";
import { VirtualListDrawnFixture } from "../../../fixtures/virtual-list-drawn.fixture";
import { VirtualListSourceFixture } from "../../../fixtures/virtual-list-source.fixture";

// A feed estimated at 50px a row and opened at row 2,000, whose items never come, so its rows keep their estimates.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Messages" [kind]="kind" [source]="source()" [position]="position" [readAheadMost]="most()">
      <ng-template [nolVirtualRow]="source()" let-item><div>{{ item }}</div></ng-template>
    </nol-virtual-list>
  `,
  styles: "nol-virtual-list { width: 400px; height: 200px; --nol-virtual-list-slot-gap: 0px; }"
})
class ReadAheadHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly position: VirtualListPosition = new VirtualListPosition(2_000, null, 0);
  public readonly source = signal(new VirtualListSourceFixture(4_000, 50));
  public readonly most = signal(48_000);
}

// A feed whose rows are 100px tall and estimated at 320px, opened at row 3,000, so the list corrects its scroll position as it measures them.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Messages" [kind]="kind" [source]="source" [position]="position" [readAhead]="8000" [readAheadMost]="48000">
      <ng-template [nolVirtualRow]="source" let-item><div class="message">{{ item }}</div></ng-template>
    </nol-virtual-list>
  `,
  styles: `nol-virtual-list { width: 400px; height: 300px; --nol-virtual-list-slot-gap: 0px; }
    .message { box-sizing: border-box; height: 100px; overflow: hidden; }`
})
class CorrectedHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly position: VirtualListPosition = new VirtualListPosition(3_000, null, 0);
  public readonly source: VirtualListSourceFixture = new VirtualListSourceFixture(4_000, 320);
}

// A feed of 1,500 rows opened at its end, of which every tenth is 100px tall and the others are folded away, so few pixels span more rows than a list keeps.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Messages" [kind]="kind" [source]="source" [readAhead]="8000" [readAheadMost]="48000">
      <ng-template [nolVirtualRow]="source" [nolVirtualRowHidden]="isFolded" let-item><div class="message">{{ item }}</div></ng-template>
    </nol-virtual-list>
  `,
  styles: `nol-virtual-list { width: 400px; height: 300px; --nol-virtual-list-slot-gap: 0px; }
    .message { box-sizing: border-box; height: 100px; overflow: hidden; }`
})
class FoldedHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly source: VirtualListSourceFixture = new VirtualListSourceFixture(1_500, 100);
  public readonly isFolded: (item: string) => boolean = item => !item.endsWith("0");
}

describe("VirtualListComponent reading ahead of a fast scroll", () => {
  let created: ComponentFixture<ReadAheadHostComponent>;
  let time: TestTimeSource;

  async function settleAsync(): Promise<void> {
    await RenderedFrameFixture.nextAsync();
    await created.whenStable();
  }

  // Steps the list as a reader does, one step each 100 ms, and gives the last row of the pages it reads and hasn't left.
  async function scrollAsync(steps: number, distance: number): Promise<number> {
    const drawn = new VirtualListDrawnFixture(DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport"));
    for (let step = 0; step < steps; step++) {
      time.advance(100);
      drawn.step(distance);
      await settleAsync();
    }
    return lastRead();
  }

  function lastRead(): number {
    return Math.max(...created.componentInstance.source().reads.filter(t => !t.abort.aborted).map(t => t.end));
  }

  function firstRead(): number {
    return Math.min(...created.componentInstance.source().reads.filter(t => !t.abort.aborted).map(t => t.start));
  }

  beforeEach(async () => {
    time = new TestTimeSource();
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: time }] });
    created = TestBed.createComponent(ReadAheadHostComponent);
    created.autoDetectChanges();
    await created.whenStable();
    await settleAsync();
  });

  it("reads the rows its reader's scroll passes in 0.8 seconds, and as far as its read-ahead alone without a farthest distance", async () => {
    const opened = lastRead();
    const fast = await scrollAsync(3, 2_000);
    created.componentInstance.most.set(0);
    await settleAsync();

    expect([opened, fast, lastRead()]).toEqual([2_050, 2_500, 2_250]);
  });

  it("keeps the reads it asked for as the scroll slows", async () => {
    const fast = await scrollAsync(3, 2_000);
    const slowed = await scrollAsync(2, 10);

    expect([fast, slowed]).toEqual([2_500, 2_500]);
  });

  it("reads no further for a jump, and as far as its read-ahead alone in a source it shows next", async () => {
    const jumped = await scrollAsync(1, 5_000);
    await scrollAsync(3, 2_000);
    created.componentInstance.source.set(new VirtualListSourceFixture(4_000, 50));
    await settleAsync();

    // The rows drawn ahead of the last scroll stay until it rests, which takes the reads a page further than at the open.
    expect([jumped, lastRead()]).toEqual([2_150, 2_100]);
  });

  it("reads as far as its read-ahead alone around each place its thumb is dragged to after a fast scroll", async () => {
    const fast = await scrollAsync(3, 2_000);
    const viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
    const box = viewport.getBoundingClientRect();
    const gutter = viewport.clientLeft > 0 ? box.left + viewport.clientLeft / 2 : box.left + (viewport.clientWidth + box.width) / 2;
    viewport.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: gutter, clientY: box.top + 8, button: 0, buttons: 1 }));
    const dragged: number[] = [];
    for (let step = 0; step < 3; step++) {
      time.advance(100);
      viewport.scrollTop += 10_000;
      viewport.dispatchEvent(new Event("scroll"));
      await settleAsync();
      dragged.push(lastRead());
    }
    document.dispatchEvent(new PointerEvent("pointerup"));

    // Each place is nearer than the scroll read, and the rows drawn ahead of that scroll stay until it rests.
    expect([fast, ...dragged]).toEqual([2_500, 2_450, 2_650, 2_850]);
  });

  it("reads as far as its read-ahead alone around the place a jump lands at after a fast scroll, by Jump to latest or by one long step back", async () => {
    await scrollAsync(3, 2_000);
    await scrollAsync(1, -40_000);
    const back = firstRead();
    await scrollAsync(3, 2_000);
    DomFixture.one(DomFixture.host(created), ".nol-virtual-list-jump").click();
    await settleAsync();

    expect([back, firstRead()]).toEqual([1_250, 3_950]);
  });

  it("counts its own corrections of the scroll position as no speed, as rows turn out shorter than their estimates", async () => {
    const corrected = TestBed.createComponent(CorrectedHostComponent);
    corrected.autoDetectChanges();
    const { source } = corrected.componentInstance;
    const settleCorrectedAsync = async (): Promise<void> => {
      await RenderedFrameFixture.nextAsync();
      await corrected.whenStable();
    };
    await settleCorrectedAsync();
    await source.answerAllAsync(settleCorrectedAsync);
    const viewport = DomFixture.one(DomFixture.host(corrected), ".nol-virtual-list-viewport");
    const drawn = new VirtualListDrawnFixture(viewport);
    const opened = viewport.scrollTop;
    for (let step = 0; step < 6; step++) {
      time.advance(100);
      drawn.step(-2_900);
      await settleCorrectedAsync();
      await source.answerAllAsync(settleCorrectedAsync);
    }
    const own = opened - viewport.scrollTop - 6 * 2_900;
    const top = Number(drawn.rows().split("-").at(0));
    const ahead = top - Math.min(...source.reads.filter(t => !t.abort.aborted).map(t => t.start));

    expect(own).toBeGreaterThan(6 * 2_900);
    expect(ahead).toBeGreaterThanOrEqual(232);
    expect(ahead).toBeLessThan(232 + 50);
  });

  it("draws every row in view of a list with more folded rows than it keeps, as it opens and after each step of a fast scroll", async () => {
    const folded = TestBed.createComponent(FoldedHostComponent);
    folded.autoDetectChanges();
    const { source } = folded.componentInstance;
    const settleFoldedAsync = async (): Promise<void> => {
      await RenderedFrameFixture.nextAsync();
      await folded.whenStable();
    };
    await settleFoldedAsync();
    await source.answerAllAsync(settleFoldedAsync);
    const viewport = DomFixture.one(DomFixture.host(folded), ".nol-virtual-list-viewport");
    const drawn = new VirtualListDrawnFixture(viewport);
    const missing = (): number => {
      const view = viewport.getBoundingClientRect();
      const shown = [...viewport.querySelectorAll(".message")].map(t => t.getBoundingClientRect());
      return shown.reduce((left, t) => left - Math.max(0, Math.min(t.bottom, view.bottom) - Math.max(t.top, view.top)), view.height);
    };
    const empty = [missing()];
    for (let step = 0; step < 4; step++) {
      time.advance(100);
      drawn.step(-2_900);
      await settleFoldedAsync();
      await source.answerAllAsync(settleFoldedAsync);
      empty.push(missing());
    }

    expect(empty).toEqual([0, 0, 0, 0, 0]);
  });
});
