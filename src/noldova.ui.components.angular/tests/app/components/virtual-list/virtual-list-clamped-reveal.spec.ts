/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ApplicationRef, Component, signal, viewChild } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListAlign } from "../../../../src/app/enums/virtual-list-align";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { FrameVirtualListSourceFixture } from "../../../fixtures/frame-virtual-list-source.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Rows" [kind]="kind()" [source]="source">
      <ng-template [nolVirtualRow]="source" let-item><div [attr.data-row]="item" [style.height.px]="item.endsWith(' 399') ? 200 : 56"></div></ng-template>
    </nol-virtual-list>
  `,
  styles: `nol-virtual-list { width: 400px; height: 300px; }`
})
class ClampedRevealHostComponent {
  public readonly kind = signal(VirtualListKind.Feed);
  public readonly list = viewChild.required(VirtualListComponent);
  public readonly source: FrameVirtualListSourceFixture = new FrameVirtualListSourceFixture(400, 160, 3);
}

describe("VirtualListComponent asked for a row as another row's height changes", () => {
  let created: ComponentFixture<ClampedRevealHostComponent>;
  let viewport: HTMLElement;

  function settledAsync(what: string): Promise<void> {
    return LayoutSettleFixture.settledAsync(what, () => `${viewport.scrollTop} ${viewport.scrollHeight} ${viewport.querySelectorAll("[data-row]").length}`, async () => {
      await RenderedFrameFixture.animationFramesAsync(4);
      await RenderedFrameFixture.nextAsync();
      await created.whenStable();
    });
  }

  async function openAtEndAsync(kind: VirtualListKind): Promise<void> {
    created = TestBed.createComponent(ClampedRevealHostComponent);
    created.componentInstance.kind.set(kind);
    created.autoDetectChanges();
    await created.whenStable();
    viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
    await settledAsync("The opened list");
    created.componentInstance.list().reveal(399, VirtualListAlign.End);
    await settledAsync("The list at its end");
  }

  // Gives a drawn row another height and says how far that moved the scroll, which the browser clamps once the rows end before the view does. The list
  // has heard of neither yet.
  function resize(row: number, height: number): number {
    const top = viewport.scrollTop;
    DomFixture.one(viewport, `[data-nol-row="${row}"] [data-row]`).style.height = `${height}px`;
    return viewport.scrollTop - top;
  }

  function placeOf(row: number): number {
    const shown = viewport.querySelector<HTMLElement>(`[data-nol-row="${row}"]`);
    return Object.isNull(shown) ? Number.NaN : Math.round(shown.getBoundingClientRect().top - viewport.getBoundingClientRect().top);
  }

  // Brings the scroll's event before the list renders the row it was asked for, or only after it has rendered it, or leaves both to the browser.
  async function showAsync(when: string): Promise<void> {
    if (when === "before the list renders")
      viewport.dispatchEvent(new Event("scroll"));
    else if (when === "once the list has rendered")
      TestBed.inject(ApplicationRef).tick();
    await settledAsync("The revealed row");
  }

  for (const kind of [VirtualListKind.Feed, VirtualListKind.Options]) {
    for (const [change, row, height, moves] of [
      ["the last row gets shorter", 399, 92, -108],
      ["the last row gets taller", 399, 300, 0],
      ["a row above the view gets shorter", 395, 6, -50],
      ["a row above the view gets taller", 395, 156, 0]
    ] as const)
      for (const [order, isFirst] of [["before", true], ["after", false]] as const)
        for (const when of ["before the list renders", "once the list has rendered", "in the browser's own order"])
          it(`shows the row at the view's top in a list of kind ${kind} when ${change} ${order} the reveal and the scroll's event comes ${when}`, async () => {
            await openAtEndAsync(kind);

            const before = isFirst ? resize(row, height) : 0;
            created.componentInstance.list().reveal(250, VirtualListAlign.Start);
            const moved = isFirst ? before : resize(row, height);
            await showAsync(when);

            expect([moved, placeOf(250)]).toEqual([moves, 0]);
          });

    it(`shows the row in a list of kind ${kind} when the person pressed a key in it before the last row got shorter`, async () => {
      await openAtEndAsync(kind);
      viewport.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift" }));

      const moved = resize(399, 92);
      created.componentInstance.list().reveal(250, VirtualListAlign.Start);
      await showAsync("before the list renders");

      expect([moved, placeOf(250)]).toEqual([-108, 0]);
    });

    it(`shows the row in a list of kind ${kind} when the last row has grown back by the time the scroll's event comes`, async () => {
      await openAtEndAsync(kind);

      const moved = resize(399, 92);
      created.componentInstance.list().reveal(250, VirtualListAlign.Start);
      resize(399, 200);
      await showAsync("before the list renders");

      expect([moved, placeOf(250)]).toEqual([-108, 0]);
    });

    it(`shows a part of a drawn row in a list of kind ${kind} when the last row has grown back by the time the scroll's event comes`, async () => {
      await openAtEndAsync(kind);

      const moved = resize(399, 92);
      created.componentInstance.list().reveal(395, VirtualListAlign.Start, 10);
      resize(399, 200);
      await showAsync("before the list renders");

      expect([moved, placeOf(395)]).toEqual([-108, -10]);
    });

    it(`lets go of the row in a list of kind ${kind} when the reader scrolls before the list renders it`, async () => {
      await openAtEndAsync(kind);

      created.componentInstance.list().reveal(250, VirtualListAlign.Start);
      const isHeld = created.componentInstance.list().isAligning();
      viewport.dispatchEvent(new WheelEvent("wheel"));
      viewport.scrollTop -= 40;
      viewport.dispatchEvent(new Event("scroll"));

      expect([isHeld, created.componentInstance.list().isAligning()]).toEqual([true, false]);
    });
  }
});
