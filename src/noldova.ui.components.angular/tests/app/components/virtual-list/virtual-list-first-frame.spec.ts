/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import type { MockInstance } from "vitest";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualListResources } from "../../../../src/app/components/virtual-list/virtual-list.resources";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListEdge } from "../../../../src/app/enums/virtual-list-edge";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
import { VirtualListSource } from "../../../../src/app/models/virtual-list-source";
import { FrameTickerFixture } from "../../../fixtures/frame-ticker.fixture";
import { HangLimitFixture } from "../../../fixtures/hang-limit.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

const estimate = 160;
const lastFlipping = "2 999";

// A chat's feed: each item's text starts with its row's height in pixels, or, while it flips, each row takes 2 px and 160 px in turn each time it is checked.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Messages" [kind]="kind" [latest]="latest" [viewFirst]="viewFirst()" [position]="position()" [source]="source()"
      (positionChange)="positions.push($event)">
      <ng-template [nolVirtualRow]="source()" [nolVirtualRowHidden]="isHidden" let-item>
        <div class="message" [style.height.px]="heightOf(item)">{{ item }}</div>
      </ng-template>
    </nol-virtual-list>
  `,
  styles: "nol-virtual-list { width: 400px; height: 600px; } .message { box-sizing: border-box; overflow: hidden; }"
})
class ChatHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly latest: VirtualListEdge = VirtualListEdge.End;
  public readonly source = signal<VirtualListSource<string>>(new ArrayVirtualListSource<string>([], t => t, estimate));
  public readonly isHidden = (item: string): boolean => item.startsWith("0 ");
  public readonly viewFirst = signal<boolean>(false);
  public readonly position = signal<VirtualListPosition | null>(null);
  public readonly positions: VirtualListPosition[] = [];
  public isFlipping: boolean = false;
  // Which of a frame's draws are the first with rows that stay as they are, or null when none is.
  public heldFrom: number | null = null;
  // How often the list drew its rows in this frame's measure, counted by its last row, which a list at its end draws each time, after the others; null
  // outside the measure.
  public draws: number | null = null;
  private readonly flipped: Set<string> = new Set();

  public heightOf(item: string): number {
    if (!this.isFlipping)
      return Number(item.split(" ")[0]);
    if (!Object.isNull(this.heldFrom))
      return this.heldHeightOf(item, this.heldFrom);
    if (this.flipped.delete(item))
      return estimate;
    this.flipped.add(item);
    return 2;
  }

  // Each row takes 2 px until the list measures it, then 160 px and 2 px in turn as the measure draws the rows again and again, and 160 px from the held
  // draw on.
  private heldHeightOf(item: string, heldFrom: number): number {
    if (Object.isNull(this.draws))
      return 2;
    const draw = this.draws + 1;
    if (item === lastFlipping)
      this.draws = draw;
    return draw >= heldFrom || draw % 2 === 1 ? estimate : 2;
  }
}

// A row a frame shows: its index and its box.
class ShownRow {
  public readonly index: string;
  public readonly box: DOMRect;

  public constructor(index: string, box: DOMRect) {
    this.index = index;
    this.box = box;
  }
}

// A feed the spec opens: its name and its rows' heights.
class FeedCase {
  public readonly name: string;
  public readonly heights: readonly number[];

  public constructor(name: string, heights: readonly number[]) {
    this.name = name;
    this.heights = heights;
  }
}

// Where a feed opens: its name in a test's title and the place it kept, or null for its end.
class OpeningPlace {
  public readonly name: string;
  public readonly position: VirtualListPosition | null;

  public constructor(name: string, position: VirtualListPosition | null) {
    this.name = name;
    this.position = position;
  }
}

// A feed's rows, whose reads finish only when released, so a spec chooses when in a frame the rows' items arrive.
class GatedSource extends VirtualListSource<string> {
  private readonly items: readonly string[];
  private readonly pending: (() => void)[] = [];

  public constructor(items: readonly string[]) {
    super(items.length, estimate);
    this.items = items;
  }

  public readAsync(start: number, end: number): Promise<readonly string[]> {
    return new Promise(resolve => this.pending.push(() => resolve(this.items.slice(start, end))));
  }

  public keyOf(item: string): string {
    return item;
  }

  public release(): void {
    for (const finish of this.pending.splice(0))
      finish();
  }
}

// A feed's rows, all known without a read, as a chat's are that were read before.
class KnownSource extends VirtualListSource<string> {
  private readonly items: readonly string[];

  public constructor(items: readonly string[]) {
    super(items.length, estimate);
    this.items = items;
  }

  public readAsync(start: number, end: number): Promise<readonly string[]> {
    return Promise.resolve(this.items.slice(start, end));
  }

  public override knownAt(index: number): string | undefined {
    return this.items[index];
  }

  public keyOf(item: string): string {
    return item;
  }
}

// What each frame paints, read by a FrameTickerFixture made after the list's observer: it runs after the list's measure, the last script before the paint.
class PaintedFrames {
  public readonly shown: string[] = [];
  private readonly root: HTMLElement;
  private readonly ticker: FrameTickerFixture;

  public constructor(root: HTMLElement) {
    this.root = root;
    this.ticker = new FrameTickerFixture(() => this.read());
  }

  // The visible rows, as index@top from the view's top, and the scroll, of the first painted frame that rendered any row.
  public get first(): string | undefined {
    return this.shown.find(t => t !== String.empty);
  }

  public get last(): string {
    return this.shown.at(-1) ?? String.empty;
  }

  // How many painted frames after the first that showed rows the list took to reach the frame it settled at.
  public get settling(): number {
    return this.shown.indexOf(this.last) - this.shown.findIndex(t => t !== String.empty);
  }

  // The visible rows of each painted frame that showed any, each run of the same ones once.
  public get views(): readonly string[] {
    const views = this.shown.filter(t => t !== String.empty).map(t => t.split("rows ")[1] ?? String.empty);
    return views.filter((t, index) => t !== views[index - 1]);
  }

  public stop(): void {
    this.ticker.stop();
  }

  private read(): void {
    const viewport = this.root.querySelector<HTMLElement>(".nol-virtual-list-viewport");
    const rows = [...this.root.querySelectorAll<HTMLElement>(".message")];
    if (Object.isNull(viewport) || rows.length === 0) {
      this.shown.push(String.empty);
      return;
    }
    const view = viewport.getBoundingClientRect();
    const visible = rows.map(t => new ShownRow((t.textContent ?? String.empty).trim().split(" ")[1] ?? String.empty, t.getBoundingClientRect()))
      .filter(t => t.box.bottom > view.top + 0.5 && t.box.top < view.bottom - 0.5)
      .map(t => `${t.index}@${Math.round(t.box.top - view.top)}`);
    this.shown.push(`scroll ${Math.round(viewport.scrollTop)} of ${viewport.scrollHeight}, rows ${visible.join(" ")}`);
  }
}


// An opened feed: the frames it painted and the positions it reported.
class OpenedFeed {
  public readonly frames: PaintedFrames;
  public readonly positions: readonly VirtualListPosition[];

  public constructor(frames: PaintedFrames, positions: readonly VirtualListPosition[]) {
    this.frames = frames;
    this.positions = positions;
  }
}

// Opens feeds, reading their frames until each settles or fails, and keeps the page's errors meanwhile.
class FeedOpening {
  public readonly errors: string[] = [];
  private readonly listen = (event: ErrorEvent): void => {
    this.errors.push(event.message);
  };

  public start(): void {
    window.addEventListener("error", this.listen);
  }

  public stop(): void {
    window.removeEventListener("error", this.listen);
  }

  public loopErrors(): string[] {
    return this.errors.filter(t => t.includes("ResizeObserver loop completed with undelivered notifications"));
  }

  public openAsync(heights: readonly number[]): Promise<OpenedFeed> {
    return this.openSourceAsync(new ArrayVirtualListSource(heights.map((h, t) => `${h} ${t}`), t => t, estimate));
  }

  // Its reads finish in a ResizeObserver made before the list's, so the items come within the frame's observers, after the rows were drawn without them
  // and before the list measures them.
  public async openGatedAsync(heights: readonly number[]): Promise<OpenedFeed> {
    const source = new GatedSource(heights.map((h, t) => `${h} ${t}`));
    const gate = new FrameTickerFixture(() => source.release());
    try {
      return await this.openSourceAsync(source);
    }
    finally {
      gate.stop();
    }
  }

  // Opens a feed that draws its view first, at its end or at a kept place.
  public openViewFirstAsync(source: VirtualListSource<string>, position: VirtualListPosition | null): Promise<OpenedFeed> {
    return this.openSourceAsync(source, true, position);
  }

  private async openSourceAsync(source: VirtualListSource<string>, isViewFirst: boolean = false, position: VirtualListPosition | null = null): Promise<OpenedFeed> {
    const created = TestBed.createComponent(ChatHostComponent);
    created.componentInstance.viewFirst.set(isViewFirst);
    created.componentInstance.position.set(position);
    const root: unknown = created.nativeElement;
    if (!(root instanceof HTMLElement))
      throw new Error("The feed's host is not an element.");
    const frames = new PaintedFrames(root);
    try {
      created.componentInstance.source.set(source);
      await vi.waitFor(() => expect(frames.first).toBeDefined(), HangLimitFixture.wait);
      await LayoutSettleFixture.settledAsync("The feed's painted frame", () => frames.last, () => RenderedFrameFixture.nextAsync());
    }
    finally {
      frames.stop();
    }
    return new OpenedFeed(frames, created.componentInstance.positions);
  }

  // Opens a feed whose rows never settle, until the list warns that it reached its bound.
  public async openFlippingAsync(warn: MockInstance<typeof console.warn>, message: string): Promise<void> {
    const created = TestBed.createComponent(ChatHostComponent);
    created.componentInstance.isFlipping = true;
    created.componentInstance.source.set(new ArrayVirtualListSource(Array.from({ length: 1000 }, (_, t) => `2 ${t}`), t => t, estimate));
    await vi.waitFor(() => expect(warn.mock.calls.some(t => t[0] === message)).toBe(true), HangLimitFixture.wait);
    created.destroy();
  }

  // Opens a feed whose rows change with each draw of the list's measure, up to the one before the last it takes in a frame, and returns once it took
  // them all. A ResizeObserver made before the list's starts the count in each frame, and one made after it ends it.
  public async openHeldAsync(): Promise<void> {
    const passes = VirtualListResources.virtualListMeasurePasses;
    const drawn: number[] = [];
    let host: ChatHostComponent | null = null;
    const starter = new FrameTickerFixture(() => {
      if (!Object.isNull(host))
        host.draws = 0;
    });
    const created = TestBed.createComponent(ChatHostComponent);
    const opened = created.componentInstance;
    const ender = new FrameTickerFixture(() => {
      drawn.push(opened.draws ?? 0);
      opened.draws = null;
    });
    try {
      host = opened;
      opened.isFlipping = true;
      opened.heldFrom = passes - 1;
      opened.source.set(new ArrayVirtualListSource(Array.from({ length: 1000 }, (_, t) => `2 ${t}`), t => t, estimate));
      await vi.waitFor(() => expect(drawn).toContain(passes), HangLimitFixture.wait);
    }
    finally {
      starter.stop();
      ender.stop();
      created.destroy();
    }
  }
}

describe("VirtualListComponent's first painted frame, as a chat's feed opens", () => {
  let opening = new FeedOpening();

  beforeEach(() => {
    opening = new FeedOpening();
    opening.start();
  });

  afterEach(() => {
    opening.stop();
    vi.restoreAllMocks();
  });

  const cases: readonly FeedCase[] = [
    new FeedCase("10 rows of 55 px, shorter than the view", Array.from({ length: 10 }, () => 55)),
    new FeedCase("1000 rows of 60 px", Array.from({ length: 1000 }, () => 60)),
    new FeedCase("10 rows of 75 px, taller than the view", Array.from({ length: 10 }, () => 75)),
    new FeedCase("1000 rows of 40 to 400 px", Array.from({ length: 1000 }, (_, t) => 40 + (t * 97) % 361))
  ];

  for (const feed of cases)
    it(`paints ${feed.name} measured, at its end, in the first frame that shows rows, with no ResizeObserver loop error or pass warning`, async () => {
      const warn = vi.spyOn(console, "warn");
      const { frames } = await opening.openAsync(feed.heights);

      expect([frames.first, opening.loopErrors(), warn.mock.calls]).toEqual([frames.last, [], []]);
      expect(frames.last.split(" ").at(-1)?.split("@")[0]).toBe(String(feed.heights.length - 1));
    });

  it("settles 1000 rows of 2 px, far below the estimate, at its end within two frames of the first that shows rows, with no pass warning", async () => {
    const warn = vi.spyOn(console, "warn");
    const { frames } = await opening.openAsync(Array.from({ length: 1000 }, () => 2));

    expect([frames.settling <= 2, opening.loopErrors(), warn.mock.calls]).toEqual([true, [], []]);
    expect(frames.last.split(" ").at(-1)?.split("@")[0]).toBe("999");
  });

  it("warns, with no ResizeObserver loop error, when rows that change at every check keep moving the range after its bound of measures in one frame", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const message = VirtualListResources.formatVirtualListMeasurePassesWarning(VirtualListResources.virtualListMeasurePasses);

    await opening.openFlippingAsync(warn, message);

    expect(opening.loopErrors()).toEqual([]);
  });

  it("gives no pass warning when its rows stop changing in the last measure it takes in one frame", async () => {
    const warn = vi.spyOn(console, "warn");

    await opening.openHeldAsync();

    expect([warn.mock.calls, opening.loopErrors()]).toEqual([[], []]);
  });

  it("reports its position once, at its end, when its first measure moves its scroll", async () => {
    const { positions } = await opening.openAsync(Array.from({ length: 1000 }, () => 60));

    expect(positions.map(t => [t.index, t.distance, t.isFollowing].join(" "))).toEqual(["990 0 true"]);
  });

  it("reports its position once, at its end, when the rows' items arrive after the rows are drawn and before the list measures them", async () => {
    const warn = vi.spyOn(console, "warn");
    const { frames, positions } = await opening.openGatedAsync(Array.from({ length: 1000 }, () => 60));

    expect([positions.map(t => [t.index, t.distance, t.isFollowing].join(" ")), frames.first, opening.loopErrors(), warn.mock.calls]).toEqual([["990 0 true"], frames.last, [], []]);
  });

  it("reports no position when its first measure leaves its scroll where it was", async () => {
    const { positions } = await opening.openAsync(Array.from({ length: 1000 }, () => estimate));

    expect(positions).toEqual([]);
  });

  const places: readonly OpeningPlace[] = [new OpeningPlace("at its end", null), new OpeningPlace("at a kept place", new VirtualListPosition(400, null, 10))];

  for (const place of places)
    for (const hidden of [10, 40])
      it(`fills its view in the first frame that shows rows when it draws its view first ${place.name}, with ${hidden} hidden rows after each shown one`, async () => {
        const warn = vi.spyOn(console, "warn");
        const items = Array.from({ length: 1000 }, (_, t) => `${t % (hidden + 1) === 0 ? 40 + (t * 97) % 261 : 0} ${t}`);
        const { frames } = await opening.openViewFirstAsync(new KnownSource(items), place.position);

        expect([frames.views, opening.loopErrors(), warn.mock.calls]).toEqual([[frames.views.at(-1)], [], []]);
      });
});
