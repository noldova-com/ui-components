/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal, viewChild } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { onTestFinished } from "vitest";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListAlign } from "../../../../src/app/enums/virtual-list-align";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { GatedVirtualListSource } from "../../../fixtures/gated-virtual-list-source.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

const height = 60;
const groupSize = 100;
const count = 1000;

// A source that has all of its rows at hand, as a chat has the messages it loaded, so the list never waits for one.
class KnownVirtualListSource extends ArrayVirtualListSource<string> {
  private readonly known: readonly string[];

  public constructor(known: readonly string[]) {
    super(known, t => t, 160);
    this.known = known;
  }

  public override knownAt(index: number): string | undefined {
    return this.known[index];
  }
}

// A source that has only its newest rows at hand, as a long chat has, and notes where each read of the others starts.
class RecentVirtualListSource extends ArrayVirtualListSource<string> {
  private readonly known: readonly string[];

  public readonly starts: number[] = [];

  public constructor(known: readonly string[]) {
    super(known, t => t, 160);
    this.known = known;
  }

  public override knownAt(index: number): string | undefined {
    return index < count - 50 ? undefined : this.known[index];
  }

  public override readAsync(start: number, end: number): Promise<readonly string[]> {
    this.starts.push(start);
    return super.readAsync(start, end);
  }
}

// A chat's feed of rows 60 px high in a view 600 px high. Each hundred rows are a group folded to its last row until it is opened.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Messages" [kind]="kind" [viewFirst]="viewFirst()" [position]="position()" [source]="source()">
      <ng-template [nolVirtualRow]="source()" [nolVirtualRowHidden]="hidden()" let-item>
        <div class="message">{{ drawn(item) }}</div>
      </ng-template>
    </nol-virtual-list>
  `,
  styles: "nol-virtual-list { width: 400px; height: 600px; --nol-virtual-list-slot-gap: 0px; } .message { box-sizing: border-box; height: var(--message-height, 60px); overflow: hidden; }"
})
class FoldedFeedHostComponent {
  public readonly list = viewChild.required<VirtualListComponent<string>>(VirtualListComponent);
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly source = signal<KnownVirtualListSource | RecentVirtualListSource | GatedVirtualListSource>(
    new KnownVirtualListSource(Array.from({ length: count }, (_, t) => String(t))));
  public readonly viewFirst = signal(true);
  public readonly position = signal<VirtualListPosition | null>(null);
  public readonly hidden = signal<(item: string) => boolean>(FoldedFeedHostComponent.foldedBut(null));

  // The rows of each pass the list drew, a new one starting once a row is drawn again.
  public readonly passes: Set<number>[] = [new Set()];

  protected drawn(item: string): string {
    if (this.passes.at(-1)?.has(Number(item)) === true)
      this.passes.push(new Set());
    this.passes.at(-1)?.add(Number(item));
    return item;
  }

  // Hides every row but the last of its group, in all groups but the opened one.
  public static foldedBut(opened: number | null): (item: string) => boolean {
    return item => Number(item) % groupSize !== groupSize - 1 && Math.floor(Number(item) / groupSize) !== opened;
  }
}

describe("VirtualListComponent with rows it knows are hidden", () => {
  let fixture: ComponentFixture<FoldedFeedHostComponent>;
  let page: FoldedFeedHostComponent;
  let made: Set<number>;
  let watcher: MutationObserver;

  beforeEach(() => {
    made = new Set();
    watcher = new MutationObserver(() => rows().forEach(t => made.add(t)));
  });

  afterEach(() => watcher.disconnect());

  function rows(): number[] {
    return DomFixture.all(DomFixture.host(fixture), "[data-nol-row]").map(t => Number(t.getAttribute("data-nol-row")));
  }

  function viewport(): HTMLElement {
    return DomFixture.one(DomFixture.host(fixture), ".nol-virtual-list-viewport");
  }

  function topOf(row: number): number {
    return Math.round(DomFixture.one(viewport(), `[data-nol-row='${row}'] .message`).getBoundingClientRect().top - viewport().getBoundingClientRect().top);
  }

  // Each row in view with its place, so a row that is missing, empty or moved shows.
  function shown(): string[] {
    return DomFixture.all(viewport(), ".message").map(t => Number(t.closest("[data-nol-row]")?.getAttribute("data-nol-row"))).filter(t => topOf(t) > -height && topOf(t) < viewport().clientHeight).map(t => `${t}@${topOf(t)}`);
  }

  function shownFrom(first: number, top: number, length: number): string[] {
    return Array.from({ length }, (_, t) => `${first + t}@${top + t * height}`);
  }

  async function settleAsync(): Promise<void> {
    await LayoutSettleFixture.settledAsync("The feed's rows", () => `${shown().join(" ")} ${viewport().scrollTop} ${viewport().scrollHeight}`, async () => {
      await RenderedFrameFixture.nextAsync();
      await RenderedFrameFixture.nextAsync();
      await fixture.whenStable();
    });
  }

  async function openAsync(position: VirtualListPosition | null = null, opened: number | null = null, hidden = FoldedFeedHostComponent.foldedBut(opened)): Promise<void> {
    fixture = TestBed.createComponent(FoldedFeedHostComponent);
    page = fixture.componentInstance;
    page.position.set(position);
    page.hidden.set(hidden);
    watcher.observe(DomFixture.host(fixture), { childList: true, subtree: true });
    await settleAsync();
  }

  it("makes elements only for the rows it shows as it opens, and counts the others at no height", async () => {
    await openAsync();

    expect([...made].sort((a, b) => a - b)).toEqual([99, 199, 299, 399, 499, 599, 699, 799, 899, 999]);
    expect([shown(), viewport().scrollHeight]).toEqual([Array.from({ length: 10 }, (_, t) => `${t * groupSize + 99}@${t * height}`), 600]);
  });

  // The passes that drew other rows than the one before, each as far as it goes.
  function drawnInPasses(): number[][] {
    const passes = page.passes.map(t => [...t].sort((a, b) => a - b));
    return passes.filter((t, index) => t.join() !== passes[index - 1]?.join());
  }

  async function openTallAsync(position: VirtualListPosition | null): Promise<void> {
    document.documentElement.style.setProperty("--message-height", "200px");
    onTestFinished(() => { document.documentElement.style.removeProperty("--message-height"); });
    await openAsync(position);
  }

  it("draws the rows in view in the first pass as it opens at the end, with the hidden rows between them left out", async () => {
    await openTallAsync(null);

    expect(drawnInPasses()[0]).toEqual(expect.arrayContaining([799, 899, 999]));
  });

  it("draws only its row before it knows the view's height as it opens between hidden rows, and all rows in view in the next pass", async () => {
    await openTallAsync(new VirtualListPosition(499, null, 0));

    expect(drawnInPasses().slice(0, 2)).toEqual([[499], expect.arrayContaining([499, 599, 699])]);
  });

  it("fills the view from the end in the second pass once it knows that the rows there are lower than estimated", async () => {
    await openAsync(null, 9);

    expect(shown().at(-1)).toBe("999@540");
    expect(drawnInPasses()[1]).toEqual(expect.arrayContaining(Array.from({ length: 10 }, (_, t) => 990 + t)));
  });

  // The rows at hand don't fill the view and its margin, so the list reaches for rows it knows nothing of before it has measured one that takes space.
  it("reads and draws only the rows near its end as it opens over a source with only its newest rows at hand, most of them hidden", async () => {
    fixture = TestBed.createComponent(FoldedFeedHostComponent);
    page = fixture.componentInstance;
    const source = new RecentVirtualListSource(Array.from({ length: count }, (_, t) => String(t)));
    page.source.set(source);
    page.viewFirst.set(false);
    page.hidden.set(t => Number(t) % 10 !== 9);
    watcher.observe(DomFixture.host(fixture), { childList: true, subtree: true });
    await settleAsync();

    expect(shown()).toEqual(Array.from({ length: 10 }, (_, t) => `${909 + 10 * t}@${t * height}`));
    expect([source.starts[0], made.size < 300]).toEqual([900, true]);
  });

  it("draws a row whose item isn't loaded, and leaves it out only once its item says it is hidden", async () => {
    fixture = TestBed.createComponent(FoldedFeedHostComponent);
    page = fixture.componentInstance;
    const source = new GatedVirtualListSource(20);
    page.source.set(source);
    page.hidden.set(t => t !== "row 0" && t !== "row 19");
    source.isHeld = true;
    await settleAsync();
    const waiting = rows();

    source.letGo();
    await settleAsync();

    expect([waiting.length > 2, rows()]).toEqual([true, [0, 19]]);
  });

  it("keeps the row in view in place as the rows above it show and hide again, and draws them at their places", async () => {
    await openAsync(new VirtualListPosition(599, null, -120), 7);
    const folded = topOf(599);

    page.hidden.set(t => FoldedFeedHostComponent.foldedBut(5)(t) && FoldedFeedHostComponent.foldedBut(7)(t));
    await settleAsync();
    const open = shown().slice(0, 3);
    page.hidden.set(FoldedFeedHostComponent.foldedBut(7));
    await settleAsync();

    expect([folded, open]).toEqual([120, shownFrom(597, 0, 3)]);
    expect([topOf(599), rows().filter(t => t >= 500 && t < 599)]).toEqual([120, []]);
  });

  it("reveals a row of a group that opens in the same moment, and the group's last row for one that stays folded", async () => {
    await openAsync(null, 9);

    page.hidden.set(t => FoldedFeedHostComponent.foldedBut(3)(t) && FoldedFeedHostComponent.foldedBut(9)(t));
    page.list().reveal(320, VirtualListAlign.Start);
    await settleAsync();
    const opened = shown();
    page.list().reveal(220, VirtualListAlign.Start);
    await settleAsync();

    expect(opened).toEqual(shownFrom(320, 0, 10));
    expect(shown().slice(0, 3)).toEqual(["299@0", "300@60", "301@120"]);
  });

  it("moves no row in view as rows above it hide while the scrollbar's thumb is held, and none on its release", async () => {
    await openAsync(null, null, () => false);
    const box = viewport().getBoundingClientRect();
    const clientX = (viewport().clientWidth + box.width) / 2 + box.left;
    viewport().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX, clientY: box.top + 8, button: 0, buttons: 1 }));
    viewport().scrollTop = 30000;
    await settleAsync();
    const held = shown();
    const first = Number(held[0]?.split("@")[0]);

    page.hidden.set(t => Number(t) === first - 1);
    await settleAsync();
    const hiding = [rows().includes(first - 2), rows().includes(first - 1), shown()];
    document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    await settleAsync();

    expect([hiding, shown()]).toEqual([[true, false, held], held]);
  });

  it("draws the rows on both sides of a long hidden run as the view scrolls across it, each once at its place", async () => {
    await openAsync(new VirtualListPosition(410, null, 0), 4);

    for (let step = 0; step < 100 && viewport().scrollTop < viewport().scrollHeight - viewport().clientHeight; step++) {
      viewport().dispatchEvent(new WheelEvent("wheel"));
      viewport().scrollTop += 480;
      await settleAsync();
    }

    expect(shown().map(t => t.split("@")[0])).toEqual(["495", "496", "497", "498", "499", "599", "699", "799", "899", "999"]);
    expect([...made].filter(t => page.hidden()(String(t)))).toEqual([]);
  });
});
