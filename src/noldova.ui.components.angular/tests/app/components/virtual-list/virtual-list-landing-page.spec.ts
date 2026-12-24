/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ApplicationRef, Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import "@noldova/context.core";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";
import { VirtualListSourceFixture } from "../../../fixtures/virtual-list-source.fixture";

@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Rows" [kind]="kind()" [source]="source()">
      <ng-template [nolVirtualRow]="source()" let-item><div [attr.data-row]="item" [style.height.px]="item.startsWith('item') ? 56 : landed()"></div></ng-template>
    </nol-virtual-list>
  `,
  styles: `nol-virtual-list { width: 400px; height: 300px; }`
})
class LandingHostComponent {
  public readonly kind = signal(VirtualListKind.Feed);
  public readonly source = signal(new VirtualListSourceFixture(0));
  public readonly landed = signal(0);
}

describe("VirtualListComponent whose next page lands after the view moved", () => {
  let created: ComponentFixture<LandingHostComponent>;
  let source: VirtualListSourceFixture;
  let viewport: HTMLElement;

  function settledAsync(what: string): Promise<void> {
    return LayoutSettleFixture.settledAsync(what, () => `${viewport.scrollTop} ${viewport.scrollHeight} ${source.describeReads().join()}`, async () => {
      await RenderedFrameFixture.nextAsync();
      await created.whenStable();
    });
  }

  function rowOf(item: string): HTMLElement | null {
    return viewport.querySelector<HTMLElement>(`[data-row="${item}"]`);
  }

  // Where a row's top stands below the view's.
  function placeOf(item: string): number {
    return DomFixture.one(viewport, `[data-row="${item}"]`).getBoundingClientRect().top - viewport.getBoundingClientRect().top;
  }

  function fromEnd(): number {
    return viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop;
  }

  function wheel(pixels: number): void {
    viewport.dispatchEvent(new WheelEvent("wheel"));
    viewport.scrollTop += pixels;
  }

  // Opens a list with only the page at one of its ends loaded, and brings that page's inner row to the given place, with the next page still held.
  async function openAsync(kind: VirtualListKind, count: number, landed: number, isAtEnd: boolean, held: string, place: number): Promise<void> {
    created = TestBed.createComponent(LandingHostComponent);
    source = new VirtualListSourceFixture(count, 60);
    created.componentInstance.kind.set(kind);
    created.componentInstance.landed.set(landed);
    created.componentInstance.source.set(source);
    created.autoDetectChanges();
    await created.whenStable();
    viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
    await settledAsync("The opened list");
    const towards = isAtEnd ? 1 : -1;
    wheel(towards * viewport.scrollHeight);
    await settledAsync("The list at its loaded end");
    await source.readAt(source.reads.findIndex(t => t.start === (isAtEnd ? count - 50 : 0) && !t.abort.aborted)).answerAsync();
    await settledAsync("The loaded page");
    for (let step = 0; Object.isNull(rowOf(held)) && step < 10; step++) {
      wheel(-towards * 500);
      await settledAsync("The list on its way");
    }
    wheel(placeOf(held) - place);
    await settledAsync("The list at the loaded rows' edge");
  }

  // Scrolls on, with the next page's rows here and drawn before the scroll's event, at the moment given, or after it without one, and says which came
  // first. The source reports the page's rows that it knows, and answers the page's read for the others.
  async function landAsync(pixels: number, momentAsync: (() => Promise<void>) | null, height: string, knows: (offset: number) => boolean): Promise<string> {
    const order: string[] = [];
    viewport.addEventListener("scroll", () => order.push("scrolled"), { once: true });
    await momentAsync?.();
    wheel(pixels);
    if (Object.isNull(momentAsync))
      await settledAsync("The list scrolled on");
    const read = source.readAt(source.reads.findIndex(t => !t.isSettled && !t.abort.aborted));
    const items = Array.from({ length: read.end - read.start }, (_, t) => `${height} ${read.start + t}`);
    const known = [...items.keys()].filter(knows);
    for (const offset of known)
      source.known.set(read.start + offset, items[offset] ?? "");
    for (const offset of known)
      source.reportUpdated(read.start + offset, 1);
    if (known.length < items.length)
      await read.answerAsync(items);
    TestBed.inject(ApplicationRef).tick();
    order.push("landed");
    await settledAsync("The landed page");
    return order.join(" ");
  }

  // Makes the second row in view taller, and says whether the first two rows' tops stayed where they were.
  async function growSecondAsync(): Promise<readonly boolean[]> {
    const box = viewport.getBoundingClientRect();
    const shown = [...viewport.querySelectorAll<HTMLElement>("[data-row]")]
      .filter(t => t.getBoundingClientRect().bottom > box.top + 1 && t.getBoundingClientRect().top < box.bottom - 1)
      .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).map(t => t.dataset["row"] ?? "");
    const [first = "", second = ""] = shown;
    const before = placeOf(first);
    const below = placeOf(second);
    DomFixture.one(viewport, `[data-row="${second}"]`).style.height = "400px";
    await settledAsync("The grown row");
    return [Math.abs(placeOf(first) - before) < 1, Math.abs(placeOf(second) - below) < 1];
  }

  // A scroll in an animation callback has its event a frame later, after the sizes of the rows that landed; one between two frames has it before them.
  const moments = [
    ["just before the event", () => RenderedFrameFixture.nextAsync()],
    ["a frame before the event", () => RenderedFrameFixture.animationFramesAsync(1)],
    ["after the event", null]
  ] as const;
  const arrivals = [
    ["read", () => false, moments],
    ["known to the source", () => true, moments.slice(0, 2)],
    ["half known to the source", (offset: number) => offset % 2 === 0, moments.slice(0, 2)]
  ] as const;

  for (const kind of [VirtualListKind.Feed, VirtualListKind.Options])
    for (const [view, isAtEnd, held, from, to] of [
      ["above every loaded row", true, "item 150", 100, 400],
      ["on the first loaded rows", true, "item 150", 100, 200],
      ["on the last loaded rows", false, "item 49", 200, 100],
      ["past every loaded row", false, "item 49", 200, -160]
    ] as const)
      for (const [size, landed] of [["shorter", 20], ["taller", 200]] as const)
        for (const [origin, knows, when] of arrivals)
          for (const [moment, momentAsync] of when)
            it(`keeps the loaded rows in place in a list of kind ${kind} when a page of rows ${size} than their estimates, ${origin}, lands ${moment} of a scroll that took the view ${view}`, async () => {
              await openAsync(kind, 200, landed, isAtEnd, held, from);

              const order = await landAsync(from - to, momentAsync, size, knows);

              expect([order, viewport.querySelectorAll(`[data-row^="${size}"]`).length > 0]).toEqual([Object.isNull(momentAsync) ? "scrolled landed" : "landed scrolled", true]);
              expect(Math.abs(placeOf(held) - to)).toBeLessThan(1);

              expect(await growSecondAsync()).toEqual([true, true]);
            });

  for (const kind of [VirtualListKind.Feed, VirtualListKind.Options])
    for (const [size, landed] of [["shorter", 20], ["taller", 200]] as const)
      for (const [origin, knows] of arrivals)
        it(`shows the first row at the view's top in a list of kind ${kind} when a page of rows ${size} than their estimates, ${origin}, lands after a jump from the end to the start`, async () => {
          await openAsync(kind, 200, landed, true, "item 150", 100);

          await landAsync(-viewport.scrollTop, null, size, knows);

          expect(viewport.scrollTop).toBe(0);
          expect(Math.abs(placeOf(`${size} 0`))).toBeLessThan(1);
        });

  it("shows a feed's first row at the view's top when its page of rows taller than their estimates lands after the Home key", async () => {
    await openAsync(VirtualListKind.Feed, 200, 200, true, "item 150", 100);

    viewport.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true, cancelable: true }));
    await landAsync(0, null, "taller", () => false);

    expect(viewport.scrollTop).toBe(0);
    expect(Math.abs(placeOf("taller 0"))).toBeLessThan(1);
  });

  for (const kind of [VirtualListKind.Feed, VirtualListKind.Options])
    it(`keeps a loaded row in view at the start of a list of kind ${kind} in place when the rows above it load taller than their estimates`, async () => {
      await openAsync(kind, 200, 200, true, "item 150", 100);
      wheel(-viewport.scrollTop);
      await settledAsync("The list at its start");
      source.know(2, 50);
      source.reportUpdated(2, 48);
      await settledAsync("The start with its first two rows not loaded");
      const place = placeOf("item 2");
      const before = [viewport.scrollTop, place > 0 && place < viewport.clientHeight, Object.isNull(rowOf("item 1"))];

      const read = source.readAt(source.reads.findIndex(t => !t.isSettled && !t.abort.aborted && t.start === 0));
      await read.answerAsync(Array.from({ length: read.end }, (_, index) => `${index < 2 ? "taller" : "item"} ${index}`));
      await settledAsync("The start with every row loaded");

      expect(before).toEqual([0, true, true]);
      expect(DomFixture.one(viewport, "[data-row='taller 1']").offsetHeight).toBe(200);
      expect(Math.abs(placeOf("item 2") - place)).toBeLessThan(1);
    });

  it("shows a feed's first row at the view's top while its thumb is held there and after it's let go, when the rows there load taller than their estimates", async () => {
    await openAsync(VirtualListKind.Feed, 200, 200, true, "item 150", 100);
    const box = viewport.getBoundingClientRect();
    const gutter = viewport.clientLeft > 0 ? box.left + viewport.clientLeft / 2 : box.left + (viewport.clientWidth + box.width) / 2;

    viewport.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: gutter, clientY: box.bottom - 8, button: 0, buttons: 1 }));
    viewport.scrollTop = 0;
    await settledAsync("The list with its thumb at the start");
    const read = source.readAt(source.reads.findIndex(t => !t.isSettled && !t.abort.aborted));
    await read.answerAsync(Array.from({ length: read.end - read.start }, (_, index) => `taller ${read.start + index}`));
    await settledAsync("The landed page under the held thumb");
    const held = [viewport.scrollTop, Math.round(placeOf("taller 0"))];
    document.dispatchEvent(new PointerEvent("pointerup"));
    await settledAsync("The list with its thumb let go");

    expect([held, [viewport.scrollTop, Math.round(placeOf("taller 0"))]]).toEqual([[0, 0], [0, 0]]);
  });

  for (const kind of [VirtualListKind.Feed, VirtualListKind.Options])
    it(`keeps the rows in view in place in a list of kind ${kind} when one grows while rows drawn far ahead wait for their items`, async () => {
      const time = new TestTimeSource();
      TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: time }] });
      await openAsync(kind, 200, 20, true, "item 150", 100);
      time.advance(16);
      await landAsync(-300, null, "shorter", () => false);

      const waiting = viewport.querySelectorAll("[data-nol-row]").length - viewport.querySelectorAll("[data-row]").length;

      expect([waiting > 1, await growSecondAsync()]).toEqual([true, [true, true]]);
    });

  for (const kind of [VirtualListKind.Feed, VirtualListKind.Options])
    for (const [origin, knows, when] of arrivals)
      for (const [moment, momentAsync] of when)
        it(`rests at the end of a list of kind ${kind} when the last page, ${origin}, lands ${moment} and ends above the place held past the loaded rows`, async () => {
          await openAsync(kind, 100, 1, false, "item 49", 200);

          const order = await landAsync(360, momentAsync, "shorter", knows);
          const rested = [order, Math.round(fromEnd())];
          const top = viewport.scrollTop;
          const isFollowing = kind === VirtualListKind.Feed;
          source.reportInserted(100, 10);
          await settledAsync("The list with rows added at its end");

          expect(rested).toEqual([Object.isNull(momentAsync) ? "scrolled landed" : "landed scrolled", 0]);
          expect(isFollowing ? Math.round(fromEnd()) : Math.round(viewport.scrollTop - top)).toBe(0);
        });

  for (const [size, landed, isReached] of [["shorter", 20, true], ["taller", 200, false]] as const)
    for (const [origin, knows, when] of arrivals)
      for (const [moment, momentAsync] of when)
        it(`${isReached ? "reaches and follows" : "doesn't follow"} a feed's end when a last page of rows ${size} than their estimates, ${origin}, lands ${moment} of a scroll to 40px from the estimated end`, async () => {
          await openAsync(VirtualListKind.Feed, 100, landed, false, "item 49", 200);

          const order = await landAsync(fromEnd() - 40, momentAsync, size, knows);
          const rested = fromEnd();
          const top = viewport.scrollTop;
          source.reportInserted(100, 10);
          await settledAsync("The feed with rows added at its end");

          expect(order).toBe(Object.isNull(momentAsync) ? "scrolled landed" : "landed scrolled");
          expect([rested < 1, isReached ? fromEnd() < 1 : Math.abs(viewport.scrollTop - top) < 1]).toEqual([isReached, true]);
        });
});
