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
import type { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
import { VirtualListSource } from "../../../../src/app/models/virtual-list-source";
import { HangLimitFixture } from "../../../fixtures/hang-limit.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

const estimate = 160;

// A chat's feed: each item's text starts with its row's height in pixels, or, while it flips, each row takes 2 px and 160 px in turn each time it is checked.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Messages" [kind]="kind" [latest]="latest" [source]="source()" (positionChange)="positions.push($event)">
      <ng-template [nolVirtualRow]="source()" let-item>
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
  public readonly positions: VirtualListPosition[] = [];
  public isFlipping: boolean = false;
  private readonly flipped: Set<string> = new Set();

  public heightOf(item: string): number {
    if (!this.isFlipping)
      return Number(item.split(" ")[0]);
    if (this.flipped.delete(item))
      return estimate;
    this.flipped.add(item);
    return 2;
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

// Runs a callback in every frame, from a ResizeObserver: in a frame, observers run in the order they were made, after the frame's animation callbacks.
// A marker it observes changes size every frame, so it runs in each.
class FrameTicker {
  private readonly marker: HTMLElement = document.createElement("div");
  private readonly observer: ResizeObserver;
  private frame: number = 0;
  private isRunning: boolean = true;

  public constructor(tick: () => void) {
    this.marker.style.cssText = "position: fixed; left: 0; top: 0; height: 1px; width: 1px; visibility: hidden;";
    document.body.append(this.marker);
    this.observer = new ResizeObserver(tick);
    this.observer.observe(this.marker);
    requestAnimationFrame(() => this.next());
  }

  public stop(): void {
    this.isRunning = false;
    this.observer.disconnect();
    this.marker.remove();
  }

  private next(): void {
    if (!this.isRunning)
      return;
    this.frame++;
    this.marker.style.width = `${1 + this.frame % 2}px`;
    requestAnimationFrame(() => this.next());
  }
}

// What each frame paints, read by a FrameTicker made after the list's observer: it runs after the list's measure, the last script before the paint.
class PaintedFrames {
  public readonly shown: string[] = [];
  private readonly root: HTMLElement;
  private readonly ticker: FrameTicker;

  public constructor(root: HTMLElement) {
    this.root = root;
    this.ticker = new FrameTicker(() => this.read());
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
    const gate = new FrameTicker(() => source.release());
    try {
      return await this.openSourceAsync(source);
    }
    finally {
      gate.stop();
    }
  }

  private async openSourceAsync(source: VirtualListSource<string>): Promise<OpenedFeed> {
    const created = TestBed.createComponent(ChatHostComponent);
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
});
