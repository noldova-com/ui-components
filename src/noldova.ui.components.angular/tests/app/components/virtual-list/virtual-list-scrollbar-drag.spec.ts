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
    </nol-virtual-list>
  `,
  styles: `nol-virtual-list { width: 400px; height: 300px; --nol-virtual-list-slot-gap: 0px; }
    .message { box-sizing: border-box; height: 50px; }
    .cover { margin: 0; }`
})
class DraggedListHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly position: VirtualListPosition = new VirtualListPosition(400, null, 0);
  public readonly source: WritableSignal<VirtualListSourceFixture> = signal(DraggedListHostComponent.numbered());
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

  function press(place: number): void {
    const box = viewport().getBoundingClientRect();
    viewport().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: box.left + viewport().clientWidth + 1, clientY: box.top + place, buttons: 1 }));
  }

  function letGo(): void {
    document.dispatchEvent(new PointerEvent("pointerup"));
  }

  function step(distance: number): void {
    viewport().scrollTop += distance;
    viewport().dispatchEvent(new Event("scroll"));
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

  it("lays the owner's cover over its rows and under its own button", () => {
    const cover = DomFixture.one(DomFixture.host(created), ".cover");
    const jump = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-jump");

    expect([cover.getBoundingClientRect().top, cover.getBoundingClientRect().left]).toEqual([viewport().getBoundingClientRect().top, viewport().getBoundingClientRect().left]);
    expect(viewport().compareDocumentPosition(cover) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
    expect([getComputedStyle(DomFixture.one(DomFixture.host(created), ".nol-virtual-list-cover")).zIndex, getComputedStyle(jump).zIndex]).toEqual(["auto", "1"]);
    expect(getComputedStyle(cover).pointerEvents).toBe("none");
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
});
