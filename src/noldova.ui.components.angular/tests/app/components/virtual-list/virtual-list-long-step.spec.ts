/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";
import { VirtualListDrawnFixture } from "../../../fixtures/virtual-list-drawn.fixture";

// A feed of rows estimated at 50px and 80px tall, in a view 900px tall, opened at row 400 with rows read on both sides of it.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Messages" [kind]="kind" [source]="source" [position]="position">
      <ng-template [nolVirtualRow]="source" let-item>
        <div class="message">{{ item }}</div>
      </ng-template>
    </nol-virtual-list>
  `,
  styles: `nol-virtual-list { width: 400px; height: 900px; --nol-virtual-list-slot-gap: 0px; }
    .message { box-sizing: border-box; height: 80px; overflow: hidden; }`
})
class LongStepHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly position: VirtualListPosition = new VirtualListPosition(400, null, 0);
  public readonly source: ArrayVirtualListSource<string> = new ArrayVirtualListSource(Array.from({ length: 1_000 }, (_, t) => `m${t}`), t => t, 50);
}

describe("VirtualListComponent after a step longer than the rows drawn around the view", () => {
  let created: ComponentFixture<LongStepHostComponent>;
  let view: HTMLElement;
  let drawn: VirtualListDrawnFixture;

  async function settleAsync(): Promise<void> {
    await RenderedFrameFixture.nextAsync();
    await created.whenStable();
  }

  async function stepAsync(distance: number): Promise<void> {
    drawn.step(distance);
    await settleAsync();
  }

  async function dragAsync(top: number): Promise<void> {
    view.scrollTop = top;
    view.dispatchEvent(new Event("scroll"));
    for (let frame = 0; frame < 4; frame++)
      await settleAsync();
  }

  function placeOf(row: number): number {
    return Math.round(DomFixture.one(view, `[data-nol-row='${row}']`).getBoundingClientRect().top - view.getBoundingClientRect().top);
  }

  beforeEach(async () => {
    created = TestBed.createComponent(LongStepHostComponent);
    created.autoDetectChanges();
    await created.whenStable();
    await settleAsync();
    view = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
    drawn = new VirtualListDrawnFixture(view);
    // Two short steps measure rows that were read since the list opened, so each row read so far counts as placed.
    await stepAsync(-90);
    await stepAsync(-90);
  });

  it.each([-750, -800, -850, 850])("moves the rows that stay in view by the step alone, %ipx, when it brings in rows never measured", async step => {
    const row = step < 0 ? 398 : 408;
    const before = placeOf(row);

    await stepAsync(step);

    expect(placeOf(row) - before).toBe(-step);
  });

  it("puts the rows at their place by offset after a step onto rows read but never measured, with no measured one in view, and keeps them there", async () => {
    await stepAsync(-2_000);
    const reached = placeOf(363);
    await settleAsync();

    // Row 388 is the first one measured, 780px above the view's top: the other 1,220px are 24.4 rows of 50px, all read ahead.
    expect([reached, placeOf(363)]).toEqual([-30, -30]);
  });

  it("shows the last row at the end and the first at the start of a scrollbar's drag to the far end and back, and moves nothing on release", async () => {
    const box = view.getBoundingClientRect();
    const clientX = view.clientLeft > 0 ? box.left + view.clientLeft / 2 : box.left + (view.clientWidth + box.width) / 2;
    view.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX, clientY: box.top + 8, button: 0, buttons: 1 }));
    const height = view.scrollHeight;

    await dragAsync(height - view.clientHeight);
    const atEnd = [placeOf(999), view.scrollHeight - height];
    await dragAsync(0);
    const atStart = [placeOf(0), view.scrollHeight - height];
    document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    for (let frame = 0; frame < 4; frame++)
      await settleAsync();

    expect([atEnd, atStart, placeOf(0)]).toEqual([[820, 0], [0, 0], 0]);
  });
});
