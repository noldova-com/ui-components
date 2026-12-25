/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, Injector, type WritableSignal, effect, signal, viewChild } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListAlign } from "../../../../src/app/enums/virtual-list-align";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";
import { VirtualListDrawnFixture } from "../../../fixtures/virtual-list-drawn.fixture";
import { VirtualListSettledFixture } from "../../../fixtures/virtual-list-settled.fixture";

// A feed whose items start with their row's height in pixels. Its source takes each row for 50px until the list measured it.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Messages" [kind]="kind" [viewFirst]="viewFirst()" [source]="source()" [position]="position()" (positionChange)="positions.push($event)">
      <ng-template [nolVirtualRow]="source()" let-item>
        <div class="message" [style.height.px]="heightOf(item)">{{ item }}</div>
      </ng-template>
    </nol-virtual-list>
  `,
  styles: `nol-virtual-list { width: 400px; height: 300px; --nol-virtual-list-slot-gap: 0px; }
    .message { box-sizing: border-box; overflow: hidden; }`
})
class ViewFirstHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly viewFirst: WritableSignal<boolean> = signal(true);
  public readonly source: WritableSignal<ArrayVirtualListSource<string>> = signal(new ArrayVirtualListSource<string>([], t => t, 50));
  public readonly position: WritableSignal<VirtualListPosition | null> = signal(null);
  public readonly wanted: WritableSignal<number | null> = signal(null);
  public readonly positions: VirtualListPosition[] = [];
  public readonly list = viewChild.required<VirtualListComponent<string>>(VirtualListComponent);

  public constructor() {
    effect(() => {
      const wanted = this.wanted();
      if (!Object.isNull(wanted))
        this.list().reveal(wanted, VirtualListAlign.Start);
    });
  }

  public heightOf(item: string): number {
    return Number(item.split(" ")[0]);
  }
}

describe("VirtualListComponent drawing its view first", () => {
  let created: ComponentFixture<ViewFirstHostComponent>;
  let host: ViewFirstHostComponent;
  let drawn: VirtualListDrawnFixture;
  let time: TestTimeSource;

  const even = (_: unknown, index: number): string => `50 ${index}`;
  const uneven = (_: unknown, index: number): string => `${40 + (index * 97) % 361} ${index}`;
  const viewport = (): HTMLElement => DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
  const last = (): number => host.source().length() - 1;

  // The rows in view, as index@top from the view's top.
  const inView = (): string => {
    const view = viewport().getBoundingClientRect();
    return [...viewport().querySelectorAll("[data-nol-row]")]
      .filter(t => t.getBoundingClientRect().bottom > view.top + 0.5 && t.getBoundingClientRect().top < view.bottom - 0.5)
      .map(t => `${t.getAttribute("data-nol-row")}@${Math.round(t.getBoundingClientRect().top - view.top)}`).join(" ");
  };

  async function settleAsync(): Promise<void> {
    await RenderedFrameFixture.nextAsync();
    await created.whenStable();
  }

  async function openAsync(item: (_: unknown, index: number) => string, position: VirtualListPosition | null = null, isOn: boolean = true,
    count: number = 2_000): Promise<void> {
    created = TestBed.createComponent(ViewFirstHostComponent);
    host = created.componentInstance;
    host.viewFirst.set(isOn);
    host.position.set(position);
    host.source.set(new ArrayVirtualListSource(Array.from({ length: count }, item), t => t, 50));
    created.autoDetectChanges();
    await created.whenStable();
    await VirtualListSettledFixture.untilAsync(host.list(), true, TestBed.inject(Injector));
    drawn = new VirtualListDrawnFixture(viewport());
  }

  // Gives the same list another source, as an app does that shows another chat in it.
  async function switchAsync(item: (_: unknown, index: number) => string, position: VirtualListPosition | null = null, count: number = 2_000): Promise<void> {
    host.position.set(position);
    host.source.set(new ArrayVirtualListSource(Array.from({ length: count }, item), t => t, 50));
    await settleAsync();
    await VirtualListSettledFixture.untilAsync(host.list(), true, TestBed.inject(Injector));
  }

  // Runs one of the opening's frames.
  async function growAsync(): Promise<void> {
    time.runFrames();
    await settleAsync();
  }

  // What the view shows in the first frame and in each of the opening's four, and what is drawn in each.
  async function framesAsync(): Promise<[string[], string[]]> {
    const views = [inView()];
    const rows = [drawn.rows()];
    for (let frame = 0; frame < 4; frame++) {
      await growAsync();
      views.push(inView());
      rows.push(drawn.rows());
    }
    return [views, rows];
  }

  beforeEach(() => {
    time = new TestTimeSource();
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: time }] });
  });

  it("draws the rows outside its view with those in it, and waits for no frame, unless its owner asks for the view first", async () => {
    await openAsync(even, new VirtualListPosition(400, null, 0), false);

    expect([drawn.rows(), time.frameCount]).toEqual(["388-418", 0]);
  });

  it("keeps the rows it drew outside its view when its owner asks for the view first after it opened", async () => {
    await openAsync(even, new VirtualListPosition(400, null, 0), false);
    host.viewFirst.set(true);
    await settleAsync();

    expect([drawn.rows(), time.frameCount]).toEqual(["388-418", 0]);
  });

  it("draws the rows in view first, settles with them, and draws those within 600px of the view in the next four frames", async () => {
    await openAsync(even, new VirtualListPosition(400, null, 0));
    const [, rows] = await framesAsync();

    expect([rows, time.frameCount]).toEqual([["400-408", "397-409", "394-412", "391-415", "388-418"], 0]);
  });

  it("moves no row in view as the rows outside it are drawn, at the end and in the middle, with rows far from their estimate", async () => {
    await openAsync(uneven);
    const [atEnd] = await framesAsync();
    const following = host.positions.map(t => t.isFollowing);
    await openAsync(uneven, new VirtualListPosition(400, null, 25));
    const [inMiddle] = await framesAsync();

    expect([new Set(atEnd).size, new Set(inMiddle).size, following]).toEqual([1, 1, [true]]);
    expect([atEnd[0]?.includes("1999@"), inMiddle[0]?.startsWith("400@-25 ")]).toEqual([true, true]);
  });

  it("keeps the rows in view at their exact place as rows with parts of a pixel are drawn above them, at the end, in the middle and up to the first row", async () => {
    const parts = (_: unknown, index: number): string => `${50 + (index * 97 % 361) / 7} ${index}`;
    const seen: number[] = [];
    const firsts: number[] = [];
    const watchAsync = async (index: number): Promise<void> => {
      const row = DomFixture.one(viewport(), `[data-nol-row="${index}"]`);
      const top = row.getBoundingClientRect().top;
      for (let frame = 0; frame < 4; frame++) {
        await growAsync();
        seen.push(Math.abs(row.getBoundingClientRect().top - top));
      }
      firsts.push(viewport().querySelectorAll('[data-nol-row="0"]').length);
    };
    await openAsync(parts, new VirtualListPosition(400, null, 25));
    await watchAsync(401);
    for (const count of [2_000, 7, 8, 9, 10]) {
      await openAsync(parts, null, true, count);
      await watchAsync(last());
    }

    expect(Math.max(...seen)).toBeLessThan(0.05);
    expect(firsts).toEqual([0, 0, 1, 1, 1, 1]);
  });

  it("keeps its rows in place at its very top as rows come and go after it opened at its end up to its first row", async () => {
    const parts = (_: unknown, index: number): string => `${50 + (index * 97 % 361) / 7} ${index}`;
    const tops: number[] = [];
    const seen: number[] = [];
    for (const count of [7, 8, 9, 10]) {
      await openAsync(parts, null, true, count);
      await framesAsync();
      drawn.step(-viewport().scrollTop);
      await settleAsync();
      tops.push(viewport().scrollTop);
      const row = DomFixture.one(viewport(), '[data-nol-row="0"]');
      const top = row.getBoundingClientRect().top;
      host.source().insert(count, [parts(null, count)]);
      await settleAsync();
      seen.push(Math.abs(row.getBoundingClientRect().top - top));
      host.source().remove(count, 1);
      await settleAsync();
      seen.push(Math.abs(row.getBoundingClientRect().top - top));
    }

    expect(tops).toEqual([0, 0, 0, 0]);
    expect(Math.max(...seen)).toBeLessThan(0.05);
  });

  it("keeps the rows of a list that fits its view at its top when one of them changes its height by a part of a pixel in one of the opening's frames", async () => {
    await openAsync(even, null, true, 3);
    const top = (): number => DomFixture.one(viewport(), '[data-nol-row="0"]').getBoundingClientRect().top - viewport().getBoundingClientRect().top;
    const opened = top();
    // The row grows by itself, as when a picture in it loads, right before the frame, so that frame is the first to measure it.
    DomFixture.at(DomFixture.all(viewport(), ".message"), 1).style.height = "50.4px";
    await growAsync();

    expect([drawn.rows(), top()]).toEqual(["0-2", opened]);
  });

  it("moves the rows in view by whole pixels as rows come and go at the end, after rows with parts of a pixel were drawn above them", async () => {
    const seen: number[] = [];
    for (const count of [2_000, 7, 8, 9, 10]) {
      await openAsync((_, index) => `${50 + (index * 97 % 361) / 7} ${index}`, null, true, count);
      await framesAsync();
      const row = DomFixture.one(viewport(), `[data-nol-row="${count - 2}"]`);
      const top = row.getBoundingClientRect().top;
      host.source().insert(count, ["40 new"]);
      await settleAsync();
      seen.push(top - row.getBoundingClientRect().top);
      host.source().remove(count, 1);
      await settleAsync();
      seen.push(top - row.getBoundingClientRect().top + 40);
    }

    expect(seen.map(t => t.toFixed(2))).toEqual(seen.map(() => "40.00"));
  });

  it("starts over with each source it is given, at its end or a kept place, also while the last one still opened, after its reader scrolled it, and after a short one", async () => {
    const atEnd = ["1994-1999", "1991-1999", "1988-1999", "1985-1999", "1982-1999"];
    const atPlace = ["700-708", "697-709", "694-712", "691-715", "688-718"];
    const seen: string[][] = [];
    await openAsync(even);
    await switchAsync(even, new VirtualListPosition(700, null, 0));
    seen.push((await framesAsync())[1]);
    drawn.step(-200);
    await settleAsync();
    await switchAsync(even);
    seen.push((await framesAsync())[1]);
    await switchAsync(even, null, 3);
    seen.push([drawn.rows()]);
    await switchAsync(even, new VirtualListPosition(700, null, 0));
    seen.push((await framesAsync())[1]);

    expect(seen).toEqual([atPlace, atEnd, ["0-2"], atPlace]);
  });

  it("moves no row in view as the rows outside it are drawn for another source, at the end and in the middle, with rows far from their estimate", async () => {
    await openAsync(uneven, new VirtualListPosition(900, null, 0));
    await framesAsync();
    await switchAsync(uneven);
    const [atEnd] = await framesAsync();
    await switchAsync(uneven, new VirtualListPosition(400, null, 25));
    const [inMiddle] = await framesAsync();

    expect([new Set(atEnd).size, new Set(inMiddle).size]).toEqual([1, 1]);
    expect([atEnd[0]?.includes("1999@"), inMiddle[0]?.startsWith("400@-25 ")]).toEqual([true, true]);
  });

  it("draws another source's rows with those in view unless its owner asks for the view first", async () => {
    await openAsync(even, null, false);
    await switchAsync(even, new VirtualListPosition(400, null, 0));

    expect([drawn.rows(), time.frameCount]).toEqual(["388-418", 0]);
  });

  it("moves no row in view when it opens at a place further down in a row than the row's estimate reaches, near and far", async () => {
    const seen: string[] = [];
    for (const distance of [60, 180, 900]) {
      await openAsync((_, index) => `${index === 400 ? 1_200 : 50} ${index}`, new VirtualListPosition(400, null, distance));
      const [views] = await framesAsync();
      seen.push(`${new Set(views).size} ${views[0]?.split(" ")[0]}`);
    }

    expect(seen).toEqual(["1 400@-60", "1 400@-180", "1 400@-900"]);
  });

  it("draws and places each step's rows within its frame's callback, before anything else can lay the list out", async () => {
    const seen: string[] = [];
    for (const position of [null, new VirtualListPosition(400, null, 25)]) {
      await openAsync((_, index) => `90 ${index}`, position);
      const view = inView();
      for (let frame = 0; frame < 4; frame++) {
        const before = viewport().querySelectorAll("[data-nol-row]").length;
        time.runFrames();
        seen.push(`${viewport().querySelectorAll("[data-nol-row]").length > before} ${inView() === view}`);
        await settleAsync();
      }
    }

    expect(new Set(seen)).toEqual(new Set(["true true"]));
  });

  it("shows no empty space and moves by the scroll's own distance when its reader scrolls before the rows outside its view are drawn", async () => {
    await openAsync(uneven, new VirtualListPosition(400, null, 0));
    const row = DomFixture.one(viewport(), "[data-nol-row=\"401\"]");
    const before = row.getBoundingClientRect().top;
    const empty = drawn.step(-200);
    await settleAsync();

    expect([empty, Math.round(row.getBoundingClientRect().top - before), time.frameCount]).toEqual([0, 200, 0]);
  });

  it("draws the rows outside its view within a key's own event, so Home, End, Page Up and Page Down find them as in any list", async () => {
    const seen: string[] = [];
    for (const key of ["Home", "End", "PageUp", "PageDown"]) {
      await openAsync(even, new VirtualListPosition(400, null, 0));
      viewport().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      seen.push(`${key} ${drawn.rows()} ${time.frameCount}`);
      created.destroy();
    }

    expect(seen).toEqual(["Home 388-418 0", "End 388-418 0", "PageUp 388-418 0", "PageDown 388-418 0"]);
  });

  it("draws the rows outside its view when a script scrolls it", async () => {
    await openAsync(even, new VirtualListPosition(400, null, 0));
    viewport().scrollTop += 100;
    viewport().dispatchEvent(new Event("scroll"));
    await settleAsync();

    expect([drawn.rows(), time.frameCount]).toEqual(["390-420", 0]);
  });

  it("puts a row an app reveals or focuses where it does in any list, before the rows outside its view are drawn, also from an effect of the app's", async () => {
    await openAsync(uneven);
    host.list().reveal(400, VirtualListAlign.Start);
    await settleAsync();
    const revealed = inView().split(" ")[0];
    await openAsync(uneven);
    host.wanted.set(400);
    await settleAsync();
    const wanted = inView().split(" ")[0];
    await openAsync(uneven);
    host.list().focusRow(400);
    await settleAsync();

    expect([revealed, wanted, inView().includes("400@"), time.frameCount]).toEqual(["400@0", "400@0", true, 0]);
  });

  it("moves no row in view, then or in the next frames, when its reader's input draws the rows outside it at once, with rows that have parts of a pixel", async () => {
    const seen: string[] = [];
    for (const position of [null, new VirtualListPosition(400, null, 25)]) {
      await openAsync((_, index) => `${40.3 + (index * 97) % 361} ${index}`, position);
      const rows = [...viewport().querySelectorAll("[data-nol-row]")];
      const places = (): string => rows.map(t => (t.getBoundingClientRect().top - viewport().getBoundingClientRect().top).toFixed(1)).join(" ");
      const opened = places();
      const count = rows.length;
      viewport().dispatchEvent(new WheelEvent("wheel"));
      seen.push(`${viewport().querySelectorAll("[data-nol-row]").length > count} ${places() === opened}`);
      for (let frame = 0; frame < 3; frame++) {
        await settleAsync();
        seen.push(`true ${places() === opened}`);
      }
    }

    expect(seen).toEqual(Array.from({ length: 8 }, () => "true true"));
  });

  it("sets off no ResizeObserver loop when an app reveals a row within its own observer, before the rows outside its view are drawn, and still follows its view's size", async () => {
    const errors: string[] = [];
    const listen = (event: ErrorEvent): void => void errors.push(event.message);
    await openAsync(even);
    window.addEventListener("error", listen);
    const sizes = new ResizeObserver(() => {
      sizes.disconnect();
      host.list().reveal(400, VirtualListAlign.Start);
    });
    sizes.observe(DomFixture.one(viewport(), "[data-nol-row=\"1999\"] .message"));
    await settleAsync();
    await settleAsync();
    window.removeEventListener("error", listen);
    const revealed = inView();
    DomFixture.one(DomFixture.host(created), "nol-virtual-list").style.height = "1500px";
    await settleAsync();
    await settleAsync();

    expect([errors, revealed, drawn.step(0)]).toEqual([[], "400@0 401@50 402@100 403@150 404@200 405@250", 0]);
    expect(inView().split(" ").at(-1)).toBe("429@1450");
  });

  it("follows its latest row when rows come or go before the rows outside its view are drawn", async () => {
    await openAsync(uneven);
    host.source().insert(2_000, ["70 new", "90 newer"]);
    await settleAsync();
    const added = [inView().includes(`${last()}@210`), time.frameCount];
    await openAsync(uneven);
    host.source().remove(1_999, 1);
    await settleAsync();

    expect([added, inView().includes(`${last()}@`), time.frameCount, viewport().scrollTop + 300]).toEqual([[true, 0], true, 0, viewport().scrollHeight]);
  });

  it("tells its place once as it opens, and nothing more as rows lower than their estimate are drawn above its view", async () => {
    await openAsync((_, index) => `30 ${index}`);
    const [views] = await framesAsync();

    expect([host.positions.map(t => `${t.index} ${t.distance} ${t.isFollowing}`), new Set(views).size]).toEqual([["1990 0 true"], 1]);
  });

  it("fills its view and follows its end as any list does when its rows are far lower than their estimate", async () => {
    const seen: string[] = [];
    for (const isOn of [false, true]) {
      await openAsync((_, index) => `2 ${index}`, null, isOn);
      seen.push(`${inView()} | ${host.positions.map(t => t.isFollowing).join(", ")}`);
    }

    expect(seen[1]).toBe(seen[0]);
    expect([drawn.step(0), inView().endsWith("1999@298")]).toEqual([0, true]);
  });

  it("follows its end from its first frame when it opens at a saved place within 120px of it, and not from one further away", async () => {
    const seen: string[] = [];
    for (const index of [1_992, 1_990]) {
      await openAsync(even, new VirtualListPosition(index, null, 0));
      const opened = host.positions.at(-1)?.isFollowing ?? false;
      host.source().insert(2_000, ["50 new"]);
      await settleAsync();
      seen.push(`${opened} ${viewport().scrollHeight - 300 - viewport().scrollTop}`);
    }

    expect(seen).toEqual(["true 0", "false 250"]);
  });

  it("follows its end when it opens hidden at a saved place within 120px of it, and shows no empty space once it is shown", async () => {
    const seen: string[] = [];
    for (const frames of [0, 4]) {
      created = TestBed.createComponent(ViewFirstHostComponent);
      host = created.componentInstance;
      DomFixture.host(created).style.display = "none";
      host.position.set(new VirtualListPosition(1_992, null, 0));
      host.source.set(new ArrayVirtualListSource(Array.from({ length: 2_000 }, even), t => t, 50));
      created.autoDetectChanges();
      await settleAsync();
      for (let frame = 0; frame < frames; frame++)
        await growAsync();

      DomFixture.host(created).style.display = String.empty;
      await settleAsync();
      const shown = inView();
      host.source().insert(2_000, ["50 new"]);
      await settleAsync();
      seen.push(`${shown} ${viewport().scrollHeight - 300 - viewport().scrollTop}`);
    }

    expect(seen).toEqual(Array(2).fill("1992@0 1993@50 1994@100 1995@150 1996@200 1997@250 0"));
  });

  it("leaves no frame waiting when it is closed before the rows outside its view are drawn", async () => {
    await openAsync(even);
    const waiting = time.frameCount;
    created.destroy();

    expect([waiting, time.frameCount]).toEqual([1, 0]);
  });
});
