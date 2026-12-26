/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListEdge } from "../../../../src/app/enums/virtual-list-edge";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutTraceFixture } from "../../../fixtures/layout-trace.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Messages" style="width: 20rem; height: 300px" [kind]="kind" [latest]="latest()" [source]="source" [jumpGap]="gap()">
      <ng-template [nolVirtualRow]="source" let-item><div class="message">{{ item }}</div></ng-template>
    </nol-virtual-list>
  `
})
class JumpGapHostComponent {
  protected readonly kind: VirtualListKind = VirtualListKind.Feed;
  protected readonly source: ArrayVirtualListSource<string> = new ArrayVirtualListSource(Array.from({ length: 200 }, (_, t) => `Message ${t}`), t => t, 30);
  public readonly latest = signal<VirtualListEdge>(VirtualListEdge.End);
  public readonly gap = signal<string | null>(null);
}

describe("VirtualListComponent's gap of Jump to latest", () => {
  let fixture: ComponentFixture<JumpGapHostComponent>;

  const list = (): HTMLElement => DomFixture.one(DomFixture.host(fixture), "nol-virtual-list");
  const jump = (): HTMLElement => DomFixture.one(list(), ".nol-virtual-list-jump");

  async function renderAsync(latest: VirtualListEdge): Promise<void> {
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(JumpGapHostComponent);
    fixture.componentInstance.latest.set(latest);
    await settleAsync();
  }

  async function settleAsync(): Promise<void> {
    await fixture.whenStable();
    await RenderedFrameFixture.animationFramesAsync(2);
    await fixture.whenStable();
  }

  function gapOf(latest: VirtualListEdge): number {
    const [view, button] = [DomFixture.one(list(), ".nol-virtual-list-viewport").getBoundingClientRect(), jump().getBoundingClientRect()];
    return latest === VirtualListEdge.End ? view.bottom - button.bottom : button.top - view.top;
  }

  afterEach(() => AppearanceFixture.reset());

  for (const latest of [VirtualListEdge.End, VirtualListEdge.Start])
    it(`moves the button at the list's ${latest === VirtualListEdge.End ? "end" : "start"} with each gap its owner binds, ahead of the variable on the list, and back without one`, async () => {
      await renderAsync(latest);
      const gaps = [gapOf(latest)];
      for (const gap of ["40px", "calc(10px - 30px)", "0px", null]) {
        fixture.componentInstance.gap.set(gap);
        await settleAsync();
        gaps.push(gapOf(latest));
      }
      list().style.setProperty("--nol-virtual-list-jump-gap", "25px");
      gaps.push(gapOf(latest));
      fixture.componentInstance.gap.set("5px");
      await settleAsync();
      gaps.push(gapOf(latest));

      const usual = AppearanceFixture.measureLook("space-3");
      expect(gaps.length).toBe(7);
      for (const [index, expected] of [usual, 40, -20, 0, usual, 25, 5].entries())
        AppearanceFixture.expectPixels(gaps[index] ?? Number.NaN, expected);
    });

  describe(LayoutTraceFixture.suite, () => {
    it("works out no row's style again for a new gap, as a change of the variable on the list does", async () => {
      await renderAsync(VirtualListEdge.End);
      const rows = list().querySelectorAll(".message").length;
      const bound = await LayoutTraceFixture.styledElementsAsync(() => {
        fixture.componentInstance.gap.set("40px");
        fixture.detectChanges();
        jump().getBoundingClientRect();
      });
      const moved = gapOf(VirtualListEdge.End);
      const inherited = await LayoutTraceFixture.styledElementsAsync(() => {
        list().style.setProperty("--nol-virtual-list-jump-gap", "25px");
        jump().getBoundingClientRect();
      });

      AppearanceFixture.expectPixels(moved, 40);
      // The button, what is in it, and its ::before and ::after, which the browser counts too.
      const own = jump().querySelectorAll("*").length + 3;
      expect([rows > own, bound > 0 && bound <= own ? "the button's own" : bound, inherited >= rows ? "every row's" : inherited]).toEqual([true, "the button's own", "every row's"]);
    });
  });
});
