/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualListResources } from "../../../../src/app/components/virtual-list/virtual-list.resources";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListEdge } from "../../../../src/app/enums/virtual-list-edge";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import type { VirtualListSource } from "../../../../src/app/models/virtual-list-source";
import { HangLimitFixture } from "../../../fixtures/hang-limit.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

const estimate = 160;

// A chat's feed: each item's text starts with its row's height in pixels.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Messages" [kind]="kind" [latest]="latest" [source]="source()">
      <ng-template [nolVirtualRow]="source()" let-item>
        <div class="message" [style.height.px]="heightOf(item)">{{ item }}</div>
      </ng-template>
    </nol-virtual-list>
  `,
  styles: "nol-virtual-list { width: 400px; height: 600px; } .message { box-sizing: border-box; overflow: hidden; }"
})
class ChatHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly latest: VirtualListEdge = VirtualListEdge.End;
  public readonly source = signal<VirtualListSource<string>>(new ArrayVirtualListSource<string>([], t => t, estimate));

  public heightOf(item: string): number {
    return Number(item.split(" ")[0]);
  }
}

// What each frame paints, read by a ResizeObserver made after the list's: in a frame, it runs after the list's measure, the last script before the
// paint. A marker it observes changes size every frame, so it runs in each.
class PaintedFrames {
  public readonly shown: string[] = [];
  private readonly marker: HTMLElement = document.createElement("div");
  private readonly observer: ResizeObserver;
  private frame: number = 0;
  private isRunning: boolean = true;

  public constructor(private readonly root: HTMLElement) {
    this.marker.style.cssText = "position: fixed; left: 0; top: 0; height: 1px; width: 1px; visibility: hidden;";
    document.body.append(this.marker);
    this.observer = new ResizeObserver(() => this.read());
    this.observer.observe(this.marker);
    requestAnimationFrame(() => this.next());
  }

  // The visible rows, as index@top from the view's top, and the scroll, of the first painted frame that rendered any row.
  public get first(): string | undefined {
    return this.shown.find(t => t !== String.empty);
  }

  public get last(): string {
    return this.shown.at(-1) ?? String.empty;
  }

  public stop(): void {
    this.isRunning = false;
    this.observer.disconnect();
    this.marker.remove();
  }

  private next(): void {
    if (!this.isRunning)
      return;
    this.frame++;
    this.marker.style.width = `${1 + this.frame % 2}px`;
    requestAnimationFrame(() => this.next());
  }

  private read(): void {
    const viewport = this.root.querySelector<HTMLElement>(".nol-virtual-list-viewport");
    const rows = [...this.root.querySelectorAll<HTMLElement>(".message")];
    if (Object.isNull(viewport) || rows.length === 0) {
      this.shown.push(String.empty);
      return;
    }
    const view = viewport.getBoundingClientRect();
    const visible = rows.map(t => [(t.textContent ?? String.empty).trim().split(" ")[1] ?? String.empty, t.getBoundingClientRect()] as const)
      .filter(([, box]) => box.bottom > view.top + 0.5 && box.top < view.bottom - 0.5)
      .map(([index, box]) => `${index}@${Math.round(box.top - view.top)}`);
    this.shown.push(`scroll ${Math.round(viewport.scrollTop)} of ${viewport.scrollHeight}, rows ${visible.join(" ")}`);
  }
}

describe("VirtualListComponent's first painted frame, as a chat's feed opens", () => {
  const loopError = "ResizeObserver loop completed with undelivered notifications";
  let errors: string[] = [];
  const listen = (event: ErrorEvent): void => {
    errors.push(event.message);
  };

  beforeEach(() => {
    errors = [];
    window.addEventListener("error", listen);
  });

  afterEach(() => {
    window.removeEventListener("error", listen);
    vi.restoreAllMocks();
  });

  async function openAsync(heights: readonly number[]): Promise<PaintedFrames> {
    const created = TestBed.createComponent(ChatHostComponent);
    const root: unknown = created.nativeElement;
    if (!(root instanceof HTMLElement))
      throw new Error("The feed's host is not an element.");
    const frames = new PaintedFrames(root);
    created.componentInstance.source.set(new ArrayVirtualListSource(heights.map((h, t) => `${h} ${t}`), t => t, estimate));
    await vi.waitFor(() => expect(frames.first).toBeDefined(), HangLimitFixture.wait);
    await LayoutSettleFixture.settledAsync("The feed's painted frame", () => frames.last, () => RenderedFrameFixture.nextAsync());
    frames.stop();
    return frames;
  }

  const cases: readonly (readonly [string, readonly number[]])[] = [
    ["10 rows of 55 px, shorter than the view", Array.from({ length: 10 }, () => 55)],
    ["1000 rows of 60 px", Array.from({ length: 1000 }, () => 60)],
    ["10 rows of 75 px, taller than the view", Array.from({ length: 10 }, () => 75)],
    ["1000 rows of 40 to 400 px", Array.from({ length: 1000 }, (_, t) => 40 + (t * 97) % 361)]
  ];

  for (const [name, heights] of cases)
    it(`paints ${name} measured, at its end, in the first frame that shows rows, with no ResizeObserver loop error or pass warning`, async () => {
      const warn = vi.spyOn(console, "warn");
      const frames = await openAsync(heights);

      expect([frames.first, errors.filter(t => t.includes(loopError)), warn.mock.calls]).toEqual([frames.last, [], []]);
      expect(frames.last.split(" ").at(-1)?.split("@")[0]).toBe(String(heights.length - 1));
    });

  it("warns, and still settles at its end, when rows far below the estimate keep moving the range after its bound of measures in one frame", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const frames = await openAsync(Array.from({ length: 1000 }, () => 2));
    const message = VirtualListResources.formatVirtualListMeasurePassesWarning(VirtualListResources.virtualListMeasurePasses);

    expect([warn.mock.calls.some(t => t[0] === message), errors.filter(t => t.includes(loopError))]).toEqual([true, []]);
    expect(frames.last.split(" ").at(-1)?.split("@")[0]).toBe("999");
  });
});
