/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ApplicationRef, Component, Directive, ElementRef, inject, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListEdge } from "../../../../src/app/enums/virtual-list-edge";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { VirtualListTokens } from "../../../../src/app/models/virtual-list-tokens";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

// A part that reads itself once the list measures its row and only then takes its whole height, as a permission card does with a wrapped command.
@Directive({ selector: "[measuredPart]" })
class MeasuredPartDirective {
  public constructor() {
    const { nativeElement } = inject<ElementRef<HTMLElement>>(ElementRef);
    inject(VirtualListTokens.drawnMeasures).add(() => {
      const height = nativeElement.offsetHeight;
      return () => {
        nativeElement.style.height = `${height + 60}px`;
        return false;
      };
    });
  }
}

// A reply history with a measured part in a row above the view, which each turn draws anew at the height it had.
@Component({
  imports: [MeasuredPartDirective, VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Replies" [kind]="kind" [latest]="latest" [source]="source">
      <ng-template [nolVirtualRow]="source" let-item>
        <div class="reply">{{ item }}</div>
        @if (item === "r30") {
          @for (at of [turn()]; track at) { <p class="part" measuredPart>{{ at }}</p> }
        }
      </ng-template>
    </nol-virtual-list>
  `,
  styles: `nol-virtual-list { width: 400px; height: 300px; } .reply { height: 40px; } .part { height: 20px; margin: 0; }`
})
class MeasuredHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly latest: VirtualListEdge = VirtualListEdge.End;
  public readonly turn = signal(0);
  public readonly source: ArrayVirtualListSource<string> = new ArrayVirtualListSource(Array.from({ length: 40 }, (_, t) => `r${t}`), t => t, 40);
}

describe("VirtualListComponent whose scroll the browser clamps as a drawn row's parts are measured", () => {
  let created: ComponentFixture<MeasuredHostComponent>;
  let viewport: HTMLElement;

  beforeEach(async () => {
    created = TestBed.createComponent(MeasuredHostComponent);
    created.autoDetectChanges();
    await created.whenStable();
    viewport = DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
    await settledAsync("The opened feed");
  });

  function settledAsync(what: string): Promise<void> {
    return LayoutSettleFixture.settledAsync(what, () => `${viewport.scrollTop} ${viewport.scrollHeight}`, () => RenderedFrameFixture.nextAsync());
  }

  function offsetOf(row: number): number {
    return DomFixture.one(viewport, `[data-nol-row="${row}"]`).getBoundingClientRect().bottom - viewport.getBoundingClientRect().bottom;
  }

  // Where the row's end is from the view's in each of the ten painted frames from the one that draws the part anew. It's drawn within that frame, after
  // the frame's scroll events, so the cut scroll's own event comes only a frame later.
  async function redrawnAsync(row: number): Promise<readonly number[]> {
    await RenderedFrameFixture.animationFramesAsync(1);
    created.componentInstance.turn.set(1);
    TestBed.inject(ApplicationRef).tick();
    await RenderedFrameFixture.paintedAsync();
    const readings = [Math.round(offsetOf(row))];
    while (readings.length < 10) {
      await RenderedFrameFixture.nextAsync();
      readings.push(Math.round(offsetOf(row)));
    }
    const part = DomFixture.one(viewport, ".part");
    expect([part.textContent, part.offsetHeight]).toEqual(["1", 80]);
    return readings;
  }

  it("keeps a following feed's last row at the view's end in every painted frame", async () => {
    expect(await redrawnAsync(39)).toEqual(Array.from({ length: 10 }, () => 0));
  });

  it("moves nothing in a feed the person has scrolled up", async () => {
    viewport.dispatchEvent(new WheelEvent("wheel"));
    viewport.scrollTop -= 40;
    await settledAsync("The feed scrolled up");
    const before = Math.round(offsetOf(38));

    expect(await redrawnAsync(38)).toEqual(Array.from({ length: 10 }, () => before));
  });
});
