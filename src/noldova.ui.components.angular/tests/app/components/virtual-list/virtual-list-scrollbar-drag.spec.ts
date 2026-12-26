/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type Signal, type WritableSignal, signal, viewChild } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualListResources } from "../../../../src/app/components/virtual-list/virtual-list.resources";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import type { VirtualListDrag } from "../../../../src/app/models/virtual-list-drag";
import { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";
import { VirtualListSourceFixture } from "../../../fixtures/virtual-list-source.fixture";

// A feed of 2,000 rows 50px tall, opened at row 400, so the middle of its thumb, 20px long, is 66px below the view's top. The first 500 rows are there
// at once, and the others only once their read is answered. Rows whose number ends with 7 are hidden.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Messages" [kind]="kind" [source]="source()" [position]="position">
      <ng-template [nolVirtualRow]="source()" [nolVirtualRowHidden]="isHidden" let-item><div class="message">{{ item }}</div></ng-template>
      <p nolVirtualListCover class="cover">Cover</p>
      @if (hasUnder()) {
        <div nolVirtualListUnder class="under">Under<span class="under-visible">Seen</span></div>
      }
    </nol-virtual-list>
  `,
  styles: `nol-virtual-list { width: 400px; height: 300px; --nol-virtual-list-slot-gap: 0px; --nol-virtual-list-ground: rgb(1, 2, 3); }
    .message { position: relative; z-index: 5; box-sizing: border-box; height: 50px; }
    .cover { position: relative; z-index: 10; margin: 0; }
    .under { position: relative; z-index: 10; pointer-events: auto; }
    .under-visible { visibility: visible; }`
})
class DraggedListHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly position: VirtualListPosition = new VirtualListPosition(400, null, 0);
  public readonly source: WritableSignal<VirtualListSourceFixture> = signal(DraggedListHostComponent.numbered());
  public readonly hasUnder: WritableSignal<boolean> = signal(true);
  public readonly list: Signal<VirtualListComponent<string>> = viewChild.required<VirtualListComponent<string>>(VirtualListComponent);
  public readonly isHidden = (item: string): boolean => item.endsWith("7");

  public static numbered(): VirtualListSourceFixture {
    const source = new VirtualListSourceFixture(2_000, 50);
    source.know(0, 500);
    return source;
  }
}

describe("VirtualListComponent.scrollbarDrag", () => {
  const onThumb: number = 66;
  const onTrack: number = 200;
  const clear: string = "rgba(0, 0, 0, 0)";
  const ground: string = "rgb(1, 2, 3)";
  let created: ComponentFixture<DraggedListHostComponent>;

  function viewport(): HTMLElement {
    return DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
  }

  function drag(): VirtualListDrag | null {
    return created.componentInstance.list().scrollbarDrag();
  }

  async function settleAsync(): Promise<void> {
    await RenderedFrameFixture.nextAsync();
    await created.whenStable();
  }

  function press(place: number, more: PointerEventInit = {}): void {
    const box = viewport().getBoundingClientRect();
    viewport().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: box.left + viewport().clientWidth + 1, clientY: box.top + place, buttons: 1, ...more }));
  }

  function isUnderSeen(): boolean {
    return DomFixture.one(DomFixture.host(created), ".under").checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  }

  function isVisiblePartSeen(): boolean {
    return DomFixture.one(DomFixture.host(created), ".under-visible").checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  }

  function places(): readonly number[] {
    return DomFixture.all(viewport(), ".nol-virtual-list-slot").map(t => t.getBoundingClientRect().top);
  }

  function rowsBox(): HTMLElement {
    return DomFixture.one(viewport(), ".nol-virtual-list-rows");
  }

  function rowsGround(): string {
    return getComputedStyle(rowsBox()).backgroundColor;
  }

  function slotGround(): string {
    return getComputedStyle(DomFixture.all(viewport(), ".nol-virtual-list-slot")[0] ?? rowsBox()).backgroundColor;
  }

  function letGo(): void {
    document.dispatchEvent(new PointerEvent("pointerup"));
  }

  function step(distance: number): void {
    viewport().scrollTop += distance;
    viewport().dispatchEvent(new Event("scroll"));
  }

  async function letGoAndEndAsync(): Promise<void> {
    letGo();
    await releaseFramesAsync();
  }

  async function releaseFramesAsync(): Promise<void> {
    await RenderedFrameFixture.animationFramesAsync(VirtualListResources.virtualListReleaseFrames);
    await settleAsync();
  }

  async function dragFarAsync(): Promise<void> {
    press(onThumb);
    step(50_000);
    await settleAsync();
  }

  beforeEach(async () => {
    created = TestBed.createComponent(DraggedListHostComponent);
    await settleAsync();
  });

  it("gives the rows in view and the thumb's middle from the drag's first step", async () => {
    press(onThumb);
    await settleAsync();
    const pressed = drag();
    step(100);
    await settleAsync();
    const view = viewport().getBoundingClientRect();
    const rows = drag()?.rows ?? [];

    expect(pressed).toBeNull();
    expect(rows.length).toBeGreaterThan(4);
    expect(rows.filter(t => t.index % 10 === 7)).toEqual([]);
    for (const row of rows) {
      const box = DomFixture.one(viewport(), `[data-nol-row="${row.index}"]`).getBoundingClientRect();
      expect(Math.abs(box.top - view.top - row.top)).toBeLessThan(1);
      expect(Math.abs(box.height - row.height)).toBeLessThan(1);
    }
    expect(drag()).toMatchObject({ isHeld: true, isDrawn: true });
    expect(Math.abs((drag()?.thumb ?? 0) - onThumb)).toBeLessThan(2);
    letGo();
  });

  it("lays an owner's plain cover over its rows, also over what a row raises, and lets the pointer through", () => {
    const cover = DomFixture.one(DomFixture.host(created), ".cover");
    const box = viewport().getBoundingClientRect();
    const [x, y] = [box.left + 100, box.top + 75];
    const through = document.elementFromPoint(x, y);
    // A plain element, which raises nothing itself.
    cover.style.position = "static";
    cover.style.zIndex = "auto";
    cover.style.pointerEvents = "auto";

    expect(cover.getBoundingClientRect().height).toBe(box.height);
    expect(through?.classList.contains("message")).toBe(true);
    expect(getComputedStyle(DomFixture.one(viewport(), ".message")).zIndex).toBe("5");
    expect(document.elementFromPoint(x, y)).toBe(cover);
  });

  it("keeps its own button over the cover, whatever the cover raises", async () => {
    viewport().dispatchEvent(new WheelEvent("wheel"));
    step(-500);
    await settleAsync();
    DomFixture.one(DomFixture.host(created), ".cover").style.pointerEvents = "auto";
    const jump = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-jump-shown");
    const box = jump.getBoundingClientRect();

    expect(jump.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))).toBe(true);
  });

  it("keeps its failed read over the cover, whatever the cover raises", async () => {
    created.componentInstance.source().readError = new Error("The rows are out of reach.");
    await dragFarAsync();
    DomFixture.one(DomFixture.host(created), ".cover").style.pointerEvents = "auto";
    const retry = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-failure button");
    const box = retry.getBoundingClientRect();

    expect(retry.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))).toBe(true);
    letGo();
  });

  it.each([55, 77])("is never there for a page or a jump from a press at %i, right beside the thumb", async place => {
    press(place);
    step(262);
    await settleAsync();
    const paged = drag();
    letGo();
    press(place + 1);
    step(-5_000);
    await settleAsync();

    expect([paged, drag()]).toEqual([null, null]);
    letGo();
  });

  it("says which rows aren't drawn yet, and ends once the thumb is released and they are", async () => {
    await dragFarAsync();
    const dragged = drag();
    letGo();
    await settleAsync();
    const released = drag();
    await created.componentInstance.source().answerAllAsync(settleAsync);
    await settleAsync();

    expect(dragged?.rows.some(t => t.isDrawn)).toBe(false);
    expect(dragged).toMatchObject({ isHeld: true, isRead: false, isDrawn: false });
    expect(released).toMatchObject({ isHeld: false, isDrawn: false });
    expect(drag()).toBeNull();
  });

  it("stays while the thumb is held over drawn rows, and ends with its release", async () => {
    press(onThumb);
    step(100);
    await settleAsync();
    const held = drag();
    letGo();
    await settleAsync();

    expect(held).toMatchObject({ isHeld: true, isDrawn: true });
    expect(drag()).toBeNull();
  });

  it("takes rows whose read failed for drawn, since the list says so in their place", async () => {
    created.componentInstance.source().readError = new Error("The rows are out of reach.");
    await dragFarAsync();
    const failed = drag();
    letGo();
    await settleAsync();

    expect(failed?.isDrawn).toBe(true);
    expect(drag()).toBeNull();
  });

  it.each(["wheel", "keydown", "pointerdown", "touchstart"])("ends at a %s after the release, also while rows are still read", async type => {
    await dragFarAsync();
    letGo();
    await settleAsync();
    const released = drag();
    DomFixture.one(viewport(), ".nol-virtual-list-rows").dispatchEvent(new Event(type, { bubbles: true }));

    expect(released).not.toBeNull();
    expect(drag()).toBeNull();
  });

  it("goes on through a wheel while the thumb is held", async () => {
    await dragFarAsync();
    viewport().dispatchEvent(new WheelEvent("wheel"));

    expect(drag()?.isHeld).toBe(true);
    letGo();
  });

  it("ends when the list gets another source", async () => {
    await dragFarAsync();
    letGo();
    created.componentInstance.source.set(DraggedListHostComponent.numbered());
    await settleAsync();

    expect(drag()).toBeNull();
  });

  it("is never there for a click on the scrollbar's track, by pages or in one jump", async () => {
    press(onTrack);
    for (const distance of [90, 90, 82, 262]) {
      step(distance);
      await settleAsync();
    }
    const paged = drag();
    letGo();
    press(onTrack);
    step(40_000);
    await settleAsync();

    expect([paged, drag()]).toEqual([null, null]);
    letGo();
  });

  it("is there once the thumb that jumped to the press is dragged on", async () => {
    press(onTrack);
    step(40_000);
    step(1_000);
    await settleAsync();

    expect(drag()?.isHeld).toBe(true);
    letGo();
  });

  it("is never there for a wheel or a key", async () => {
    viewport().dispatchEvent(new WheelEvent("wheel"));
    step(50_000);
    await settleAsync();
    const wheeled = drag();
    viewport().dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }));
    await settleAsync();

    expect([wheeled, drag()]).toEqual([null, null]);
  });

  it("shows what lies under the rows from the press on the thumb until the released rows are drawn, and moves nothing at the press", async () => {
    const before = [isUnderSeen(), ...places()];
    press(onThumb);
    await settleAsync();
    const pressed = [isUnderSeen(), ...places()];
    step(50_000);
    await settleAsync();
    const dragged = isUnderSeen();
    letGo();
    await settleAsync();
    const released = isUnderSeen();
    await created.componentInstance.source().answerAllAsync(settleAsync);
    await settleAsync();

    expect(before.length).toBeGreaterThan(5);
    expect(before[0]).toBe(false);
    expect(pressed).toEqual([true, ...before.slice(1)]);
    expect([dragged, released, isUnderSeen()]).toEqual([true, true, false]);
  });

  it("hides what lies under the rows again when the thumb is pressed and never dragged", async () => {
    press(onThumb);
    await settleAsync();
    const pressed = isUnderSeen();
    await letGoAndEndAsync();

    expect([pressed, isUnderSeen(), drag()]).toEqual([true, false, null]);
  });

  it("keeps what lies under the rows for the drag's last step, which can come after the release, until its rows are drawn", async () => {
    press(onThumb);
    step(100);
    await settleAsync();
    letGo();
    TestBed.tick();
    const released = isUnderSeen();
    step(50_000);
    await releaseFramesAsync();
    const late = [isUnderSeen(), drag()?.isHeld, drag()?.isDrawn];
    const thumb = drag()?.thumb ?? 0;
    const middle = 10 + viewport().scrollTop / (viewport().scrollHeight - 300) * 280;
    await created.componentInstance.source().answerAllAsync(settleAsync);
    await settleAsync();

    expect(released).toBe(true);
    expect(late).toEqual([true, false, false]);
    expect(Math.abs(thumb - middle)).toBeLessThan(1);
    expect([isUnderSeen(), drag()]).toEqual([false, null]);
  });

  it("ends what lies under the rows at once for a wheel right after the release, whose steps are no drag's", async () => {
    press(onThumb);
    step(100);
    await settleAsync();
    letGo();
    viewport().dispatchEvent(new WheelEvent("wheel"));
    step(50_000);
    await settleAsync();

    expect([isUnderSeen(), drag()]).toEqual([false, null]);
  });

  it("never shows what lies under the rows for a click on the track, a wheel or a key", async () => {
    const seen: boolean[] = [];
    press(onTrack);
    await settleAsync();
    seen.push(isUnderSeen());
    step(262);
    await settleAsync();
    seen.push(isUnderSeen());
    letGo();
    viewport().dispatchEvent(new WheelEvent("wheel"));
    step(50_000);
    await settleAsync();
    seen.push(isUnderSeen());
    viewport().dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }));
    await settleAsync();

    expect([...seen, isUnderSeen()]).toEqual([false, false, false, false]);
  });

  it("hides what lies under the rows also where a part of it is visible by a rule of its own", async () => {
    const seen = [isVisiblePartSeen()];
    press(onThumb);
    await settleAsync();
    seen.push(isVisiblePartSeen());
    step(100);
    await settleAsync();
    seen.push(isVisiblePartSeen());
    await letGoAndEndAsync();

    expect([...seen, isVisiblePartSeen()]).toEqual([false, true, true, false]);
  });

  it.each([
    ["a finger", { pointerType: "touch" }],
    ["the middle button", { pointerType: "mouse", button: 1, buttons: 4 }],
    ["the secondary button", { pointerType: "mouse", button: 2, buttons: 2 }]
  ])("shows neither what lies under the rows nor a drag for %s on the thumb, also once it moves", async (_name, input) => {
    const seen: boolean[] = [];
    press(onThumb, input);
    for (const distance of [0, 100, 40_000, 1_000]) {
      step(distance);
      await settleAsync();
      seen.push(isUnderSeen() || drag() !== null);
    }

    expect(seen).toEqual([false, false, false, false]);
    letGo();
  });

  it("shows what lies under the rows for the primary button of a mouse", async () => {
    press(onThumb, { pointerType: "mouse", button: 0 });
    await settleAsync();

    expect(isUnderSeen()).toBe(true);
    letGo();
  });

  it("never shows what lies under the rows of a list that has nothing to scroll", async () => {
    const short = new VirtualListSourceFixture(3, 50);
    short.know(0, 3);
    created.componentInstance.source.set(short);
    await settleAsync();
    press(onThumb);
    await settleAsync();
    const pressed = isUnderSeen();
    step(100);
    await settleAsync();

    expect(viewport().scrollHeight).toBe(viewport().clientHeight);
    expect([pressed, isUnderSeen(), drag()]).toEqual([false, false, null]);
    letGo();
  });

  it("shows what lies under the rows once the thumb that jumped to the press is dragged on", async () => {
    press(onTrack);
    step(40_000);
    step(1_000);
    await settleAsync();

    expect(isUnderSeen()).toBe(true);
    letGo();
  });

  it("gives the rows a ground only while something is shown under them, so nothing shines through", async () => {
    const rest = [rowsGround(), slotGround()];
    press(onThumb);
    await settleAsync();
    const pressed = [rowsGround(), slotGround()];
    const clip = getComputedStyle(rowsBox()).backgroundClip;
    step(100);
    await settleAsync();
    const dragged = [rowsGround(), slotGround()];
    await letGoAndEndAsync();

    expect(rest).toEqual([clear, clear]);
    expect(pressed).toEqual([ground, clear]);
    expect([clip, getComputedStyle(rowsBox()).backgroundClip]).toEqual(["content-box", "border-box"]);
    expect(dragged).toEqual([clear, ground]);
    expect([rowsGround(), slotGround()]).toEqual([clear, clear]);
  });

  it("gives the rows no ground when nothing lies under them", async () => {
    created.componentInstance.hasUnder.set(false);
    await settleAsync();
    press(onThumb);
    await settleAsync();
    const pressed = [rowsGround(), slotGround()];
    step(100);
    await settleAsync();

    expect([...pressed, rowsGround(), slotGround()]).toEqual([clear, clear, clear, clear]);
    letGo();
  });

  it("keeps what lies under the rows under them, whatever it raises", async () => {
    press(onThumb);
    await settleAsync();
    const box = viewport().getBoundingClientRect();
    const layers = document.elementsFromPoint(box.left + 100, box.top + 75);

    expect(layers.findIndex(t => t.classList.contains("message"))).toBeGreaterThanOrEqual(0);
    expect(layers.findIndex(t => t.classList.contains("under"))).toBeGreaterThan(layers.findIndex(t => t.classList.contains("nol-virtual-list-viewport")));
    letGo();
  });
});
