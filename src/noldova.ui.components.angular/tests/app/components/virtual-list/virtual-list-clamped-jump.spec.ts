/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { ToolCallComponent } from "../../../../src/app/components/tool-call/tool-call.component";
import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { ToolCallKind } from "../../../../src/app/enums/tool-call-kind";
import { ToolCallStatus } from "../../../../src/app/enums/tool-call-status";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { ToolCall } from "../../../../src/app/models/tool-call";
import { provideCodeHighlighting } from "../../../../src/app/services/provide-code-highlighting";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

class MixedRow {
  public readonly id: string;
  public readonly height: number;
  public readonly call: ToolCall | null;

  public constructor(at: number, height: number) {
    this.id = `row ${at}`;
    this.height = height;
    this.call = at % 4 === 3 ? new ToolCall(this.id, `Read ${at}.ts`, ToolCallKind.Read, ToolCallStatus.Succeeded) : null;
  }
}

@Component({
  imports: [ToolCallComponent, VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Turns" [kind]="kind" [source]="source()">
      <ng-template [nolVirtualRow]="source()" let-item>
        <div class="text" [style.height.px]="item.height">{{ item.id }}</div>
        @if (item.call; as call) {
          <nol-tool-call [call]="call" />
        }
      </ng-template>
    </nol-virtual-list>
  `,
  styles: "nol-virtual-list { width: 600px; height: 700px; }"
})
class MixedFeedHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  // Tall rows up to the last twenty, whose short ones leave the rows of the end far less height than those the reader scrolled up to.
  public readonly source = signal(new ArrayVirtualListSource(
    Array.from({ length: 60 }, (_, t) => new MixedRow(t, t < 40 ? DomFixture.at([1000, 40, 700, 300], t % 4) : 40)), t => t.id, 200));
}

// The render that draws the end's rows leaves the padding above the rows the reader came from until the list pads them anew, and the tool calls of the
// drawn rows are measured in the same render: a layout before the new padding cuts the scroll short, which isn't the reader's move.
describe("VirtualListComponent jumping to the end of rows of mixed heights", () => {
  let created: ComponentFixture<MixedFeedHostComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideCodeHighlighting()] });
    AppearanceFixture.apply();
  });

  afterEach(() => {
    created.destroy();
    AppearanceFixture.reset();
  });

  const root = (): HTMLElement => DomFixture.host(created);
  const viewport = (): HTMLElement => DomFixture.one(root(), ".nol-virtual-list-viewport");
  const fromEnd = (): number => Math.round(viewport().scrollHeight - viewport().clientHeight - viewport().scrollTop);

  async function settleAsync(): Promise<void> {
    await LayoutSettleFixture.settledAsync("the feed's rows and scroll",
      () => `${root().querySelectorAll("[data-nol-row]").length} ${viewport().scrollHeight} ${viewport().scrollTop}`, async () => {
        await created.whenStable();
        await RenderedFrameFixture.nextAsync();
        await created.whenStable();
      });
  }

  async function scrollUpAsync(by: number): Promise<void> {
    viewport().dispatchEvent(new WheelEvent("wheel", { deltaY: -by }));
    viewport().scrollTop -= by;
    await settleAsync();
  }

  for (const way of ["End", "Jump to latest after a click in the list"])
    it(`reaches the end and follows it with ${way}, from every place the reader scrolled up to`, async () => {
      created = TestBed.createComponent(MixedFeedHostComponent);
      await settleAsync();
      const missed: string[] = [];

      for (let by = 1000; by <= 5000; by += 250) {
        await scrollUpAsync(by);
        const from = fromEnd();
        if (way === "End")
          viewport().dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true, cancelable: true }));
        else {
          viewport().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
          DomFixture.one(root(), ".nol-virtual-list-jump").click();
        }
        await settleAsync();
        if (from < 500 || fromEnd() !== 0 || DomFixture.one(root(), ".nol-virtual-list-jump").classList.contains("nol-virtual-list-jump-shown"))
          missed.push(`${from} px up: ${fromEnd()} px short`);
      }

      expect(missed).toEqual([]);
    });
});
