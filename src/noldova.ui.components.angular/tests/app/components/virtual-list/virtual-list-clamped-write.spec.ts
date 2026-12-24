/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { afterNextRender, ApplicationRef, Component, Directive, ElementRef, inject, signal, viewChild } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { onTestFinished } from "vitest";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListAlign } from "../../../../src/app/enums/virtual-list-align";
import { VirtualListEdge } from "../../../../src/app/enums/virtual-list-edge";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import type { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

// A part that takes its gap only after the render that draws it has been laid out, as a message's part does.
@Directive({ selector: "[lateGap]" })
class LateGapDirective {
  public constructor() {
    const { nativeElement } = inject<ElementRef<HTMLElement>>(ElementRef);
    afterNextRender({ read: () => nativeElement.classList.add("gapped") });
  }
}

// A reply history whose last reply ends on a step, which is drawn anew once it has run.
@Component({
  imports: [LateGapDirective, VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Replies" [kind]="kind" [latest]="latest" [source]="source">
      <ng-template [nolVirtualRow]="source" let-item>
        <div class="reply">{{ item }}</div>
        @if (item === "r39") {
          @switch (step()) {
            @case ("running") { <p class="step" lateGap>Running</p> }
            @case ("ran") { <p class="step" lateGap>Ran</p> }
            @case ("plain") { <p class="step">Ran</p> }
          }
        }
      </ng-template>
    </nol-virtual-list>
  `,
  styles: `nol-virtual-list { width: 400px; height: 300px; } .reply { height: 40px; } .step { height: 20px; margin: 0; }
    .gapped { padding-top: 3px; }`
})
class StepHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly latest: VirtualListEdge = VirtualListEdge.End;
  public readonly step = signal("running");
  public readonly source: ArrayVirtualListSource<string> = new ArrayVirtualListSource(Array.from({ length: 40 }, (_, t) => `r${t}`), t => t, 40);
}

class SizedRow {
  public readonly id: number;
  public readonly height: number;

  public constructor(id: number, height: number) {
    this.id = id;
    this.height = height;
  }
}

// Who scrolls to a list's end, and whether the list has drawn a row's new height by then.
class EndScroll {
  public readonly who: string;
  public readonly isScript: boolean;
  public readonly isAtRest: boolean;

  public constructor(who: string, isScript: boolean, isAtRest: boolean) {
    this.who = who;
    this.isScript = isScript;
    this.isAtRest = isAtRest;
  }
}

@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Replies" [kind]="kind()" [latest]="latest()" [source]="source()" (positionChange)="positions.push($event)">
      <ng-template [nolVirtualRow]="source()" let-item><div [attr.data-row]="item.id" [style.height.px]="item.height"></div></ng-template>
    </nol-virtual-list>
  `,
  styles: `nol-virtual-list { width: 400px; height: 600px; }`
})
class SizedRowsHostComponent {
  public readonly kind = signal(VirtualListKind.Feed);
  public readonly latest = signal(VirtualListEdge.End);
  public readonly list = viewChild.required(VirtualListComponent);
  public readonly positions: VirtualListPosition[] = [];
  public readonly source = signal(new ArrayVirtualListSource<SizedRow>([], t => `${t.id}`));
}

describe("VirtualListComponent whose own scroll the browser clamps", () => {
  let created: ComponentFixture<StepHostComponent>;
  let viewport: HTMLElement;

  beforeEach(async () => {
    created = TestBed.createComponent(StepHostComponent);
    created.autoDetectChanges();
    await created.whenStable();
    viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
    await settledAsync("The opened feed");
  });

  function settledAsync(what: string): Promise<void> {
    return LayoutSettleFixture.settledAsync(what, () => `${viewport.scrollTop} ${viewport.scrollHeight}`, () => RenderedFrameFixture.nextAsync());
  }

  function fromEnd(): number {
    return viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop;
  }

  // What the given reading is after each of the next ten painted frames.
  async function paintedAsync(read: () => number): Promise<readonly number[]> {
    const readings: number[] = [];
    for (let frame = 0; frame < 10; frame++) {
      await RenderedFrameFixture.nextAsync();
      readings.push(Math.round(read()));
    }
    return readings;
  }

  function change(step: string): void {
    created.componentInstance.step.set(step);
    created.componentInstance.source.replace(39, ["r39"]);
  }

  function offsetOf(row: number): number {
    return DomFixture.one(viewport, `[data-nol-row="${row}"]`).getBoundingClientRect().bottom - viewport.getBoundingClientRect().bottom;
  }

  it("keeps a following feed's last row at the view's end in every painted frame as a part of it is replaced by one that takes its gap a layout later", async () => {
    change("ran");
    const readings = await paintedAsync(() => offsetOf(39));

    expect(DomFixture.one(viewport, ".step").textContent).toBe("Ran");
    expect([...readings, fromEnd()]).toEqual(Array.from({ length: 11 }, () => 0));
  });

  it("rests at the end of rows that stay shorter", async () => {
    change("plain");
    const readings = await paintedAsync(() => offsetOf(39));

    expect([...readings, fromEnd()]).toEqual(Array.from({ length: 11 }, () => 0));
  });

  it("moves nothing in a feed the person has scrolled up", async () => {
    viewport.dispatchEvent(new WheelEvent("wheel"));
    viewport.scrollTop -= 200;
    await settledAsync("The feed scrolled up");
    const before = Math.round(offsetOf(33));
    change("ran");
    const readings = await paintedAsync(() => offsetOf(33));

    expect(readings).toEqual(Array.from({ length: 10 }, () => before));
    expect(Math.round(fromEnd())).toBe(200);
  });

  // Renders the new step in one task, so the list's write is clamped and no frame has been laid out since, and says how far short of the end it is.
  function clamp(): number {
    change("ran");
    TestBed.inject(ApplicationRef).tick();
    return fromEnd();
  }

  it("shows the last row's end in the next painted frame when that row grows between the clamped write and the frame's layout", async () => {
    const short = clamp();
    DomFixture.one(viewport, "[data-nol-row=\"39\"] .reply").style.height = "60px";
    await RenderedFrameFixture.nextAsync();

    expect([short, Math.round(offsetOf(39)), fromEnd()]).toEqual([3, 0, 0]);
  });

  for (const distance of [30, 200])
    it(`leaves the person's scroll of ${distance}px where it goes when it comes between the clamped write and the frame's layout`, async () => {
      const short = clamp();
      viewport.dispatchEvent(new WheelEvent("wheel"));
      viewport.scrollTop -= distance;
      viewport.dispatchEvent(new Event("scroll"));
      const left = viewport.scrollTop;
      const readings = await paintedAsync(() => viewport.scrollTop - left);

      expect([short, ...readings]).toEqual([3, ...Array.from({ length: 10 }, () => 0)]);
    });

  it("leaves the scroll a wheel handler makes in the animation frame after the clamped write, before the scroll's event tells the list", async () => {
    const short = clamp();
    const end = viewport.scrollTop;
    viewport.dispatchEvent(new WheelEvent("wheel"));
    requestAnimationFrame(() => {
      viewport.scrollTop -= 30;
    });
    const readings = await paintedAsync(() => end - viewport.scrollTop);

    expect([short, ...readings]).toEqual([3, ...Array.from({ length: 10 }, () => 30)]);
  });

  it("leaves the view where the person holds its scrollbar when the press comes between the clamped write and the frame's layout", async () => {
    const short = clamp();
    const box = viewport.getBoundingClientRect();
    const gutter = viewport.clientLeft > 0 ? box.left + viewport.clientLeft / 2 : box.left + (viewport.clientWidth + box.width) / 2;
    viewport.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: gutter, clientY: box.top + 8, button: 0, buttons: 1 }));
    const pressed = viewport.scrollTop;
    await RenderedFrameFixture.nextAsync();
    await RenderedFrameFixture.nextAsync();
    const held = viewport.scrollTop;
    document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    await settledAsync("The released feed");

    expect([short, held, fromEnd()]).toEqual([3, pressed, 0]);
  });

  it("keeps the place it wants when the view leaves the document between the clamped write and the frame's layout", async () => {
    const page = DomFixture.host(created);
    const parent = DomFixture.one(document.documentElement, "body");
    const short = clamp();
    page.remove();
    await RenderedFrameFixture.nextAsync();
    await RenderedFrameFixture.nextAsync();
    parent.append(page);
    const back = fromEnd();
    await settledAsync("The feed put back");

    expect([short, back <= 3, Math.round(offsetOf(39)), fromEnd()]).toEqual([3, true, 0, 0]);
  });
});

describe("VirtualListComponent whose content gets shorter as it measures", () => {
  let created: ComponentFixture<SizedRowsHostComponent>;
  let viewport: HTMLElement;

  async function renderAsync(kind: VirtualListKind, heights: readonly number[], estimate: number, latest: VirtualListEdge = VirtualListEdge.End): Promise<void> {
    created = TestBed.createComponent(SizedRowsHostComponent);
    created.componentInstance.kind.set(kind);
    created.componentInstance.latest.set(latest);
    created.componentInstance.source.set(new ArrayVirtualListSource(heights.map((t, u) => new SizedRow(u, t)), t => `${t.id}`, estimate));
    created.autoDetectChanges();
    await created.whenStable();
    viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
    await settledAsync("The opened list");
  }

  function settledAsync(what: string): Promise<void> {
    return LayoutSettleFixture.settledAsync(what, () => `${viewport.scrollTop} ${viewport.scrollHeight}`, () => RenderedFrameFixture.nextAsync());
  }

  // Where a row's top stands below the view's.
  function placeOf(id: number): number {
    return DomFixture.one(viewport, `[data-row="${id}"]`).getBoundingClientRect().top - viewport.getBoundingClientRect().top;
  }

  function fromEnd(): number {
    return viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop;
  }

  // A scroll of the reader's own, which has ended by the time the rows it brings are measured, or goes on.
  function scroll(pixels: number, isEnded: boolean): void {
    viewport.dispatchEvent(new WheelEvent("wheel"));
    viewport.scrollTop += pixels;
    viewport.dispatchEvent(new Event("scroll"));
    if (isEnded)
      viewport.dispatchEvent(new Event("scrollend"));
  }

  for (const kind of [VirtualListKind.Feed, VirtualListKind.Options])
    for (const [when, isEnded] of [["after the scroll ended", true], ["while the scroll goes on", false]] as const) {
      it(`keeps the row a reader scrolled up to in a list of kind ${kind} as the rows above render far shorter than their estimates ${when}`, async () => {
        await renderAsync(kind, [...Array.from({ length: 8 }, () => 400), ...Array.from({ length: 116 }, () => 22), 68, 1036], 160);
        scroll(viewport.scrollHeight, true);
        await settledAsync("The list at its end");
        const estimated = viewport.scrollHeight;

        scroll(placeOf(124), isEnded);
        const before = placeOf(124);
        await settledAsync("The list scrolled up");

        expect([Math.abs(before) < 1, estimated - viewport.scrollHeight > 1000]).toEqual([true, true]);
        expect(Math.abs(placeOf(124) - before)).toBeLessThan(1);
      });

      it(`keeps the row a reader scrolled down to in a list of kind ${kind} as the rows below render shorter than their estimates ${when}`, async () => {
        await renderAsync(kind, Array.from({ length: 60 }, () => 60), 160);
        scroll(-viewport.scrollHeight, true);
        await settledAsync("The list at its start");
        const estimated = viewport.scrollHeight;

        scroll(500, isEnded);
        const before = placeOf(10);
        await settledAsync("The list scrolled down");

        expect([Math.round(before), viewport.scrollHeight < estimated]).toEqual([100, true]);
        expect(Math.abs(placeOf(10) - before)).toBeLessThan(1);
      });

      it(`rests at the end a reader scrolled down to in a list of kind ${kind} as the rows there render shorter than their estimates ${when}`, async () => {
        await renderAsync(kind, Array.from({ length: 60 }, () => 60), 160);
        scroll(-viewport.scrollHeight, true);
        await settledAsync("The list at its start");

        scroll(viewport.scrollHeight, isEnded);
        await settledAsync("The list at its end");

        expect([Math.round(placeOf(59)), Math.round(fromEnd())]).toEqual([540, 0]);
      });

      for (const [direction, first, second] of [["up", 0, -200], ["down", -500, 300]] as const)
        for (const [change, shorten] of [
          ["a row above closes", (source: ArrayVirtualListSource<SizedRow>): void => source.replace(25, [new SizedRow(25, 60)])],
          ["rows above are taken out", (source: ArrayVirtualListSource<SizedRow>): void => source.remove(23, 3)]
        ] as const)
          it(`keeps the row a reader scrolled ${direction} to in a list of kind ${kind} as ${change} ${when}`, async () => {
            await renderAsync(kind, Array.from({ length: 40 }, (_, t) => t === 25 ? 400 : 60), 60);
            scroll(viewport.scrollHeight, true);
            await settledAsync("The list at its end");
            scroll(first, true);
            await settledAsync("The list before the scroll");
            const tall = viewport.scrollHeight;

            scroll(second, isEnded);
            const before = placeOf(32);
            shorten(created.componentInstance.source());
            await settledAsync("The shorter list");

            expect([Math.round(before), tall - viewport.scrollHeight > 300, Math.round(fromEnd())]).toEqual([320, true, 200]);
            expect(Math.abs(placeOf(32) - before)).toBeLessThan(1);
          });
    }

  for (const kind of [VirtualListKind.Feed, VirtualListKind.Options])
    for (const { who, isScript, isAtRest } of [
      new EndScroll("a reader", false, true),
      new EndScroll("a reader, before the list has drawn a row's new height,", false, false),
      new EndScroll("a script", true, true)
    ])
      it(`shows the last row whole in a list of kind ${kind} where ${who} scrolls to the end from between two pixels, and the rows end between two`, async () => {
        await renderAsync(kind, Array.from({ length: 20 }, (_, t) => t === 10 ? 60.25 : 60), 60);
        scroll(-viewport.scrollHeight, true);
        await settledAsync("The list at its start");
        scroll(300, true);
        await settledAsync("The list between its ends");
        created.componentInstance.source().replace(2, [new SizedRow(2, 60.375)]);
        await settledAsync("The list between two pixels");
        if (isAtRest)
          await RenderedFrameFixture.animationFramesAsync(4);
        const between = [viewport.scrollTop, placeOf(5)];

        if (isScript)
          viewport.scrollTop = viewport.scrollHeight;
        else
          scroll(viewport.scrollHeight, true);
        await settledAsync("The list at its end");

        expect([between, viewport.scrollTop, fromEnd(), placeOf(19)]).toEqual([[300, 0], 601, 0, 539.625]);
      });

  for (const kind of [VirtualListKind.Feed, VirtualListKind.Options])
    for (const side of ["height", "width"] as const)
      it(`shows the last row whole in a list of kind ${kind} where a script scrolls to the end in the frame that measures a row's new ${side}`, async () => {
        await renderAsync(kind, Array.from({ length: 20 }, (_, t) => t === 10 ? 60.25 : 60), 60);
        scroll(-viewport.scrollHeight, true);
        await settledAsync("The list at its start");
        scroll(300, true);
        await settledAsync("The list between its ends");
        created.componentInstance.source().replace(2, [new SizedRow(2, 60.375)]);
        await settledAsync("The list between two pixels");
        await RenderedFrameFixture.animationFramesAsync(4);
        const slot = DomFixture.one(viewport, "[data-nol-row=\"12\"]");
        const row = DomFixture.one(slot, "[data-row]");

        await new Promise<void>(resolve => {
          requestAnimationFrame(() => {
            if (side === "height")
              row.style.height = "60.125px";
            else
              slot.style.width = "300px";
            viewport.scrollTop = viewport.scrollHeight;
            resolve();
          });
        });
        await settledAsync("The list at its end");

        expect([viewport.scrollTop, fromEnd(), placeOf(19)]).toEqual([601, 0, side === "height" ? 539.75 : 539.625]);
      });

  for (const kind of [VirtualListKind.Feed, VirtualListKind.Options])
    it(`leaves a reader who scrolls to the end of the rows drawn there in a list of kind ${kind}, as rows added below them wait to be drawn`, async () => {
      await renderAsync(kind, Array.from({ length: 20 }, (_, t) => t === 10 ? 60.25 : 60), 60);
      scroll(-viewport.scrollHeight, true);
      await settledAsync("The list at its start");
      scroll(300, true);
      await settledAsync("The list between its ends");
      created.componentInstance.source().replace(2, [new SizedRow(2, 60.375)]);
      await settledAsync("The list between two pixels");
      await RenderedFrameFixture.animationFramesAsync(4);

      created.componentInstance.source().insert(20, Array.from({ length: 15 }, (_, t) => new SizedRow(100 + t, 60)));
      scroll(viewport.scrollHeight, true);
      await settledAsync("The list with rows below");

      expect(Math.abs(placeOf(19) - 540.25)).toBeLessThan(1);
    });

  // Text lines at a scaled font leave a chat's rows at 64ths of a pixel.
  for (const who of ["a reader", "a script"])
    it(`ends a chat at its last row and follows the next one where ${who} scrolls to its end from between two pixels, for rows as tall as a chat's`, async () => {
      const heights = [36.796875, 57.59375, 119.390625, 23.859375, 88.1875, 240.671875, 61.4375];
      await renderAsync(VirtualListKind.Feed, Array.from({ length: 40 }, (_, t) => DomFixture.at(heights, t % heights.length)), 60);
      const missed: string[] = [];

      for (let step = 1; step <= 12; step++) {
        scroll(-700, true);
        await settledAsync("The chat scrolled up");
        const { source } = created.componentInstance;
        const changed = source().length() - 12;
        source().replace(changed, [new SizedRow(200 + step, 60 + step * 5 / 64)]);
        await settledAsync("The chat between two pixels");
        if (who === "a script")
          viewport.scrollTop = viewport.scrollHeight;
        else
          scroll(viewport.scrollHeight, true);
        await settledAsync("The chat at its end");
        const last = DomFixture.one(viewport, `[data-nol-row="${source().length() - 1}"]`);
        const cut = last.getBoundingClientRect().bottom - viewport.getBoundingClientRect().bottom;
        const isFollowing = created.componentInstance.positions.at(-1)?.isFollowing;
        source().insert(source().length(), [new SizedRow(300 + step, DomFixture.at(heights, step % heights.length))]);
        await settledAsync("The chat with a new last row");
        const added = DomFixture.one(viewport, `[data-row="${300 + step}"]`).getBoundingClientRect().bottom - viewport.getBoundingClientRect().bottom;
        if (Math.abs(cut) > 0.5 || isFollowing !== true || Math.abs(added) > 0.5)
          missed.push(`${step}: the last row ends ${cut}px past the view, following ${isFollowing}, the next one ${added}px`);
      }

      expect(missed).toEqual([]);
    });

  for (const kind of [VirtualListKind.Feed, VirtualListKind.Options])
    it(`puts the row back in a list of kind ${kind} when the rows above grow back in the frame in which the browser clamped the scroll`, async () => {
      await renderAsync(kind, Array.from({ length: 40 }, (_, t) => t === 25 ? 400 : 60), 60);
      scroll(viewport.scrollHeight, true);
      await settledAsync("The list at its end");
      scroll(-200, true);
      await settledAsync("The list scrolled up");
      const before = placeOf(32);
      const closed = DomFixture.one(viewport, "[data-row=\"25\"]");

      closed.style.height = "60px";
      const clamped = fromEnd();
      viewport.dispatchEvent(new Event("scroll"));
      closed.style.height = "400px";
      await settledAsync("The list grown back");

      expect([Math.round(before), clamped, Math.round(fromEnd())]).toEqual([320, 0, 200]);
      expect(Math.abs(placeOf(32) - before)).toBeLessThan(1);
    });

  // Makes the rows shorter and draws the change. The clamp's scroll event comes before the frame's layout, as it does after a change made between two
  // frames, or only in the next frame, as it does after a change made within one.
  async function shortenAsync(isEventFirst: boolean, shorten: (source: ArrayVirtualListSource<SizedRow>) => void): Promise<void> {
    if (!isEventFirst)
      await RenderedFrameFixture.animationFramesAsync(1);
    shorten(created.componentInstance.source());
    TestBed.inject(ApplicationRef).tick();
    if (isEventFirst)
      viewport.dispatchEvent(new Event("scroll"));
    await settledAsync("The shorter list");
  }

  // Takes out the last five of twenty rows, which leaves the view's place past the new end.
  function removeLastAsync(isEventFirst: boolean): Promise<void> {
    return shortenAsync(isEventFirst, t => t.remove(15, 5));
  }

  function add(isLast: boolean): void {
    const source = created.componentInstance.source();
    source.insert(isLast ? source.length() : 0, Array.from({ length: 5 }, (_, t) => new SizedRow(100 + t, 60)));
  }

  for (const [what, kind, latest] of [["an options list", VirtualListKind.Options, VirtualListEdge.End],
    ["a feed with its newest row first", VirtualListKind.Feed, VirtualListEdge.Start]] as const)
    for (const [when, isEventFirst] of [["before", true], ["after", false]] as const) {
      it(`rests ${what} at its new end once its last rows are taken out, so rows added there later move nothing, with the clamp's scroll event ${when} the frame's layout`, async () => {
        await renderAsync(kind, Array.from({ length: 20 }, () => 60), 60, latest);
        scroll(420, true);
        await settledAsync("The list scrolled down");

        await removeLastAsync(isEventFirst);
        const ended = [viewport.scrollTop, Math.round(fromEnd()), Math.round(placeOf(7))];
        const told = created.componentInstance.positions.at(-1);
        add(true);
        await settledAsync("The list with new last rows");

        expect([ended, told?.index, told?.distance]).toEqual([[300, 0, 120], 5, 0]);
        expect([viewport.scrollTop, Math.round(placeOf(7))]).toEqual([300, 120]);
      });

      it(`brings a row ${what} was asked to show back to its place once rows below it leave and come back, with the clamp's scroll event ${when} the frame's layout`, async () => {
        await renderAsync(kind, Array.from({ length: 20 }, () => 60), 60, latest);
        created.componentInstance.list().reveal(7, VirtualListAlign.Start);
        await settledAsync("The list at the row it was asked to show");
        const shown = Math.round(placeOf(7));

        await removeLastAsync(isEventFirst);
        const ended = [viewport.scrollTop, Math.round(placeOf(7))];
        add(true);
        await settledAsync("The list with new last rows");

        expect([shown, ended, viewport.scrollTop, Math.round(placeOf(7))]).toEqual([0, [300, 120], 420, 0]);
      });
    }

  // The view starts at row 7 of twenty, 180px from the end, and row 13 stays in view in every case. No case leaves the reader within 120px of a first row
  // that is the newest, where the feed follows it.
  for (const [what, kind, latest] of [["an options list", VirtualListKind.Options, VirtualListEdge.End],
    ["a feed with its newest row last", VirtualListKind.Feed, VirtualListEdge.End],
    ["a feed with its newest row first", VirtualListKind.Feed, VirtualListEdge.Start]] as const)
    for (const [change, isAbove, shorten] of [
      ["rows above the reader are taken out", true, (source: ArrayVirtualListSource<SizedRow>): void => source.remove(0, 4)],
      ["the reader's rows are taken out", false, (source: ArrayVirtualListSource<SizedRow>): void => source.remove(7, 5)],
      ["rows below the reader are taken out", false, (source: ArrayVirtualListSource<SizedRow>): void => source.remove(15, 5)],
      ["rows below the reader close", false, (source: ArrayVirtualListSource<SizedRow>): void =>
        source.replace(15, Array.from({ length: 5 }, (_, t) => new SizedRow(15 + t, 10)))]
    ] as const)
      for (const [when, isEventFirst] of [["before", true], ["after", false]] as const)
        for (const [resized, isResized] of [["no other row's height changing", false], ["a row in view getting shorter too", true]] as const)
          for (const [edge, isLast] of [["first", false], ["last", true]] as const)
            it(`holds a place ${what} can reach once ${change}, so rows added ${edge} bring back no old one, with the clamp's scroll event ${when} the frame's layout and ${resized}`, async () => {
              await renderAsync(kind, Array.from({ length: 20 }, () => 60), 60, latest);
              scroll(420 - viewport.scrollTop, true);
              await settledAsync("The list scrolled to the reader's place");
              const opened = Math.round(placeOf(7));

              await shortenAsync(isEventFirst, source => {
                if (isResized)
                  source.replace(13, [new SizedRow(13, 50)]);
                shorten(source);
              });
              const held = [opened, isAbove ? Math.round(placeOf(7)) : Math.round(fromEnd())];
              const before = placeOf(13);
              add(isLast);
              await settledAsync("The list with new rows");

              expect(held).toEqual([0, 0]);
              if (isLast && !isAbove && kind === VirtualListKind.Feed && latest === VirtualListEdge.End)
                expect([Math.round(fromEnd()), Math.round(placeOf(104))]).toEqual([0, 540]);
              else
                expect(Math.abs(placeOf(13) - before)).toBeLessThan(1);
            });

  for (const [change, shorten] of [
    ["are taken out", (source: ArrayVirtualListSource<SizedRow>): void => source.remove(6, 5)],
    ["are replaced by shorter ones", (source: ArrayVirtualListSource<SizedRow>): void =>
      source.replace(6, Array.from({ length: 5 }, (_, t) => new SizedRow(6 + t, 10)))],
    ["close by themselves", (): void => {
      for (let id = 6; id < 11; id++)
        DomFixture.one(viewport, `[data-row="${id}"]`).style.height = "10px";
    }]
  ] as const)
    for (const [when, isEventFirst] of [["before", true], ["after", false]] as const)
      for (const [edge, isLast] of [["first", false], ["last", true]] as const)
        it(`keeps a feed that follows its newest row first at its start once its last rows ${change} and others are added ${edge}, with the clamp's scroll event ${when} the frame's layout`, async () => {
          await renderAsync(VirtualListKind.Feed, Array.from({ length: 11 }, () => 60), 60, VirtualListEdge.Start);
          scroll(20, true);
          await settledAsync("The feed scrolled a little");
          const opened = [viewport.scrollTop, created.componentInstance.positions.at(-1)?.isFollowing];

          await shortenAsync(isEventFirst, shorten);
          const short = viewport.scrollTop;
          add(isLast);
          await settledAsync("The feed with new rows");

          expect([opened, short, viewport.scrollTop]).toEqual([[20, true], 0, 0]);
        });

  // Resolves as the browser brings the view's scroll event, which it does only in the frame after the one that laid the scroll out, and keeps that event
  // from the list until the signal ends.
  function heldScrollAsync(signal: AbortSignal): Promise<void> {
    return new Promise<void>(resolve => {
      document.addEventListener("scroll", event => {
        if (event.target !== viewport)
          return;
        event.stopPropagation();
        resolve();
      }, { capture: true, signal });
    });
  }

  it("keeps a feed that follows its newest row first at its start when rows are added right after the frame that clamped it, before the clamp's scroll event", async () => {
    await renderAsync(VirtualListKind.Feed, Array.from({ length: 11 }, () => 60), 60, VirtualListEdge.Start);
    scroll(20, true);
    await settledAsync("The feed scrolled a little");
    const opened = viewport.scrollTop;

    const holding = new AbortController();
    onTestFinished(() => holding.abort());
    await RenderedFrameFixture.animationFramesAsync(1);
    const telling = heldScrollAsync(holding.signal);
    created.componentInstance.source().remove(6, 5);
    TestBed.inject(ApplicationRef).tick();
    await telling;
    const short = viewport.scrollTop;
    add(true);
    TestBed.inject(ApplicationRef).tick();
    holding.abort();
    viewport.dispatchEvent(new Event("scroll"));
    await settledAsync("The feed with new rows");

    expect([opened, short, viewport.scrollTop]).toEqual([20, 0, 0]);
  });
});
