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
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";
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

  // Scrolls on, with the next page answered and drawn before the scroll's event or after it, and says which came first.
  async function landAsync(pixels: number, isBeforeEvent: boolean, height: string): Promise<string> {
    const order: string[] = [];
    viewport.addEventListener("scroll", () => order.push("scrolled"), { once: true });
    const answerAsync = async (): Promise<void> => {
      const read = source.readAt(source.reads.findIndex(t => !t.isSettled && !t.abort.aborted));
      await read.answerAsync(Array.from({ length: read.end - read.start }, (_, t) => `${height} ${read.start + t}`));
      TestBed.inject(ApplicationRef).tick();
      order.push("landed");
    };
    if (isBeforeEvent)
      await RenderedFrameFixture.animationFramesAsync(1);
    wheel(pixels);
    if (!isBeforeEvent)
      await settledAsync("The list scrolled on");
    await answerAsync();
    await settledAsync("The landed page");
    return order.join(" ");
  }

  for (const kind of [VirtualListKind.Feed, VirtualListKind.Options])
    for (const [view, isAtEnd, held, from, to] of [
      ["above every loaded row", true, "item 150", 100, 400],
      ["on the first loaded rows", true, "item 150", 100, 200],
      ["on the last loaded rows", false, "item 49", 200, 100],
      ["past every loaded row", false, "item 49", 200, -160]
    ] as const)
      for (const [size, landed] of [["shorter", 20], ["taller", 200]] as const)
        for (const [when, isBeforeEvent] of [["before", true], ["after", false]] as const)
          it(`keeps the loaded rows in place in a list of kind ${kind} when a page of rows ${size} than their estimates lands ${when} the event of a scroll that took the view ${view}`, async () => {
            await openAsync(kind, 200, landed, isAtEnd, held, from);
            const tall = viewport.scrollHeight;

            const order = await landAsync(from - to, isBeforeEvent, size);

            expect([order, Math.sign(viewport.scrollHeight - tall)]).toEqual([isBeforeEvent ? "landed scrolled" : "scrolled landed", size === "taller" ? 1 : -1]);
            expect(Math.abs(placeOf(held) - to)).toBeLessThan(1);

            const box = viewport.getBoundingClientRect();
            const shown = [...viewport.querySelectorAll<HTMLElement>("[data-row]")].filter(t => t.getBoundingClientRect().bottom > box.top + 1 && t.getBoundingClientRect().top < box.bottom - 1)
              .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).map(t => t.dataset["row"] ?? "");
            const [first = "", second = ""] = shown;
            const before = placeOf(first);
            const below = placeOf(second);
            DomFixture.one(viewport, `[data-row="${second}"]`).style.height = "400px";
            await settledAsync("The grown row");

            expect([Math.abs(placeOf(first) - before) < 1, Math.abs(placeOf(second) - below) < 1]).toEqual([true, true]);
          });

  for (const kind of [VirtualListKind.Feed, VirtualListKind.Options])
    for (const [when, isBeforeEvent] of [["before", true], ["after", false]] as const)
      it(`rests at the end of a list of kind ${kind} when the last page lands ${when} the scroll's event and ends above the place held past the loaded rows`, async () => {
        await openAsync(kind, 100, 1, false, "item 49", 200);

        const order = await landAsync(360, isBeforeEvent, "shorter");
        const rested = [order, Math.round(fromEnd())];
        const top = viewport.scrollTop;
        const isFollowing = kind === VirtualListKind.Feed;
        source.reportInserted(100, 10);
        await settledAsync("The list with rows added at its end");

        expect(rested).toEqual([isBeforeEvent ? "landed scrolled" : "scrolled landed", 0]);
        expect(isFollowing ? Math.round(fromEnd()) : Math.round(viewport.scrollTop - top)).toBe(0);
      });
});
