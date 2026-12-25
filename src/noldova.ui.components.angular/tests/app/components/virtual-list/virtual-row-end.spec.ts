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
import { VirtualRowEndDirective } from "../../../../src/app/components/virtual-list/virtual-row-end.directive";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

class CountedSource extends ArrayVirtualListSource<string> {
  public reads: number = 0;

  public override readAsync(start: number, end: number): Promise<readonly string[]> {
    this.reads++;
    return super.readAsync(start, end);
  }
}

@Component({
  imports: [VirtualListComponent, VirtualRowDirective, VirtualRowEndDirective],
  template: `
    <nol-virtual-list label="Lines" [kind]="feed" [source]="source()">
      <ng-template [nolVirtualRow]="source()" [nolVirtualRowHidden]="isHidden" let-item let-previousEnd="previousEnd">
        <div class="line" [attr.data-line]="item" [attr.data-previous]="previousEnd" [class.spaced]="previousEnd === 'folded'" [nolVirtualRowEnd]="endOf(item)">
          {{ item }}<span [nolVirtualRowEnd]="secondOf(item)"></span>
          @if (item === conditional()) {
            <b nolVirtualRowEnd="folded"></b>
          }
        </div>
      </ng-template>
    </nol-virtual-list>
    <span class="outside" nolVirtualRowEnd="folded"></span>
  `,
  styles: "nol-virtual-list { width: 400px; height: 300px; } .line { height: 20px; } .line.spaced { padding-block-start: 12px; }"
})
class RowEndHostComponent {
  protected readonly feed: VirtualListKind = VirtualListKind.Feed;
  public readonly ends: WritableSignal<ReadonlyMap<string, string>> = signal(new Map<string, string>());
  public readonly list: Signal<VirtualListComponent<string>> = viewChild.required<VirtualListComponent<string>>(VirtualListComponent);
  public readonly seconds: WritableSignal<ReadonlyMap<string, string>> = signal(new Map<string, string>());
  public readonly conditional: WritableSignal<string | null> = signal(null);
  public readonly hidden: WritableSignal<readonly string[]> = signal([]);
  public readonly source: WritableSignal<ArrayVirtualListSource<string>> = signal(RowEndHostComponent.sourceOf(["a", "b", "c", "d", "e", "f"]));
  protected readonly isHidden = (item: string): boolean => this.hidden().includes(item);

  public static sourceOf(items: readonly string[]): ArrayVirtualListSource<string> {
    return new ArrayVirtualListSource(items, t => t, 20);
  }

  protected endOf(item: string): string | null {
    return this.ends().get(item) ?? null;
  }

  protected secondOf(item: string): string | null {
    return this.seconds().get(item) ?? null;
  }
}

describe("VirtualRowEndDirective", () => {
  let fixture: ComponentFixture<RowEndHostComponent>;
  let host: RowEndHostComponent;

  beforeEach(async () => {
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(RowEndHostComponent);
    host = fixture.componentInstance;
    await settleAsync();
  });

  afterEach(() => {
    fixture.destroy();
    AppearanceFixture.reset();
  });

  const root = (): HTMLElement => DomFixture.host(fixture);
  const viewport = (): HTMLElement => DomFixture.one(root(), ".nol-virtual-list-viewport");
  const rowsHeight = (): number => DomFixture.one(root(), ".nol-virtual-list-rows").getBoundingClientRect().height;
  const line = (item: string): HTMLElement => DomFixture.one(root(), `[data-line="${item}"]`);
  const previousOf = (items: readonly string[]): (string | null)[] => items.map(t => line(t).getAttribute("data-previous"));

  async function settleAsync(): Promise<void> {
    await LayoutSettleFixture.settledAsync("the list's rows", () => `${root().querySelectorAll("[data-nol-row]").length} ${viewport().scrollHeight} ${root().querySelectorAll(".spaced").length}`,
      async () => {
        await fixture.whenStable();
        await RenderedFrameFixture.nextAsync();
        await fixture.whenStable();
      });
  }

  async function markAsync(ends: readonly (readonly [string, string])[]): Promise<void> {
    host.ends.set(new Map(ends));
    await settleAsync();
  }

  async function changeAsync(change: () => void): Promise<void> {
    change();
    await settleAsync();
  }

  async function scrollAsync(top: number): Promise<void> {
    viewport().dispatchEvent(new WheelEvent("wheel"));
    viewport().scrollTop = top;
    viewport().dispatchEvent(new Event("scroll"));
    await settleAsync();
  }

  const items = (count: number): string[] => Array.from({ length: count }, (_, t) => `i${t}`);

  it("gives a row the end the row before it marks, and none to the first row or a row after an unmarked one", async () => {
    await markAsync([["a", "folded"], ["c", "line"], ["d", "folded"], ["f", "folded"]]);

    expect(previousOf(["a", "b", "c", "d", "e", "f"])).toEqual([null, "folded", null, "line", "folded", null]);
  });

  it("passes over the rows hidden before a row, however many, to the end of the last one shown, and to none when no row is shown before it", async () => {
    await markAsync([["a", "folded"], ["c", "line"], ["d", "folded"]]);
    await changeAsync(() => host.hidden.set(["d"]));
    const afterOne = previousOf(["a", "b", "c", "e", "f"]);
    await changeAsync(() => host.hidden.set(["b", "c", "d"]));
    const afterThree = previousOf(["a", "e", "f"]);
    await changeAsync(() => host.hidden.set(["a", "b", "c", "d"]));
    const afterAll = previousOf(["e", "f"]);
    await changeAsync(() => host.hidden.set([]));

    expect([afterOne, afterThree, afterAll]).toEqual([[null, "folded", null, "line", null], [null, "folded", null], [null, null]]);
    expect(previousOf(["a", "b", "c", "d", "e", "f"])).toEqual([null, "folded", null, "line", "folded", null]);
  });

  it("gives a row the same end before and after rows that are hidden come between it and the row before it", async () => {
    await changeAsync(() => host.source.set(RowEndHostComponent.sourceOf(["a", "d", "e"])));
    await markAsync([["a", "folded"]]);
    const before = [previousOf(["d"]), [line("d").getBoundingClientRect().height]];
    host.hidden.set(["b", "c"]);
    await changeAsync(() => host.source.set(RowEndHostComponent.sourceOf(["a", "b", "c", "d", "e"])));

    expect([previousOf(["d"]), [line("d").getBoundingClientRect().height]]).toEqual(before);
    expect(before[0]).toEqual(["folded"]);
  });

  it("measures the next row again when the row before changes its end, so the rows after it and the list's height follow, and again when the end is cleared", async () => {
    const before = [line("d").getBoundingClientRect().top, line("e").getBoundingClientRect().top, rowsHeight()];
    await markAsync([["c", "folded"]]);
    const marked = [line("d").getBoundingClientRect().top, line("e").getBoundingClientRect().top, rowsHeight()];
    await markAsync([["c", "line"]]);
    const changed = [line("d").getBoundingClientRect().top, line("e").getBoundingClientRect().top, rowsHeight()];
    await markAsync([]);
    const cleared = [line("d").getBoundingClientRect().top, line("e").getBoundingClientRect().top, rowsHeight()];

    expect(marked.map((t, i) => Math.round(t - DomFixture.at(before, i)))).toEqual([0, 12, 12]);
    expect(changed.map((t, i) => Math.round(t - DomFixture.at(before, i)))).toEqual([0, 0, 0]);
    expect(cleared.map((t, i) => Math.round(t - DomFixture.at(before, i)))).toEqual([0, 0, 0]);
  });

  it("keeps the ends it was told by their items' keys across a new source holding the same keys, and gives none to a key it was not told", async () => {
    await markAsync([["b", "folded"]]);
    host.source.set(RowEndHostComponent.sourceOf(["z", "a", "b", "c", "d"]));
    await settleAsync();

    expect(previousOf(["z", "a", "b", "c", "d"])).toEqual([null, null, null, "folded", null]);
  });

  it("ends a row with several marks as the one that set a value last, and as the one before when that one clears", async () => {
    const seen: (string | null)[] = [];
    for (const change of [
      (): void => host.ends.set(new Map([["c", "folded"]])),
      (): void => host.seconds.set(new Map([["c", "line"]])),
      (): void => host.ends.set(new Map([["c", "wide"]])),
      (): void => host.seconds.set(new Map()),
      (): void => host.ends.set(new Map())
    ]) {
      await changeAsync(change);
      seen.push(...previousOf(["d"]));
    }

    expect(seen).toEqual(["folded", "line", "wide", "wide", null]);
  });

  it("drops a mark whose element leaves a row that stays rendered, without the mark first going to null", async () => {
    await changeAsync(() => host.conditional.set("c"));
    const marked = previousOf(["c", "d"]);
    const top = line("e").getBoundingClientRect().top;
    await changeAsync(() => host.conditional.set(null));

    expect([marked, previousOf(["c", "d"])]).toEqual([[null, "folded"], [null, null]]);
    expect(Math.round(top - line("e").getBoundingClientRect().top)).toBe(12);
  });

  it("keeps a row's end while the row is scrolled out of the rendered rows and the row after it is still rendered", async () => {
    await changeAsync(() => host.source.set(RowEndHostComponent.sourceOf(items(200))));
    await markAsync(items(200).map(t => [t, "folded"] as const));
    await scrollAsync(1000);
    await scrollAsync(2000);
    const rendered = DomFixture.all(root(), "[data-line]").map(t => Number(t.getAttribute("data-line")?.slice(1)));
    const first = Math.min(...rendered);

    expect([first > 0, rendered.includes(first - 1), previousOf([`i${first}`])]).toEqual([true, false, ["folded"]]);
  });

  it("measures again a focused row's next row when the focused row's end changes after the next row left the rendered rows", async () => {
    await changeAsync(() => host.source.set(RowEndHostComponent.sourceOf(items(200))));
    host.list().focusRow(0);
    await settleAsync();
    await scrollAsync(2000);
    const before = rowsHeight();
    await markAsync([["i0", "folded"]]);
    const after = rowsHeight();

    expect(Math.round(after - before)).toBe(12);
  });

  it("measures again the next row shown after a focused row and its hidden ones when the focused row's end changes after they left the rendered rows", async () => {
    host.hidden.set(["i1", "i2"]);
    await changeAsync(() => host.source.set(RowEndHostComponent.sourceOf(items(200))));
    host.list().focusRow(0);
    await settleAsync();
    await scrollAsync(2000);
    const before = rowsHeight();
    await markAsync([["i0", "folded"]]);
    const after = rowsHeight();

    expect(Math.round(after - before)).toBe(12);
  });

  it("reads again and measures a focused row's next row that the list dropped from its items when the focused row's end changes", async () => {
    await changeAsync(() => host.source.set(RowEndHostComponent.sourceOf(items(1000))));
    host.list().focusRow(0);
    await settleAsync();
    await scrollAsync(10000);
    const before = rowsHeight();
    await markAsync([["i0", "folded"]]);
    const after = rowsHeight();

    expect(Math.round(after - before)).toBe(12);
  });

  it.each([2, 60])("reads again and measures the next row shown after a focused row when the list dropped it and the %s hidden rows between them from its items", async count => {
    host.hidden.set(items(count + 1).slice(1));
    await changeAsync(() => host.source.set(RowEndHostComponent.sourceOf(items(1000))));
    host.list().focusRow(0);
    await settleAsync();
    await scrollAsync(10000);
    const before = rowsHeight();
    await markAsync([["i0", "folded"]]);
    const after = rowsHeight();

    expect(Math.round(after - before)).toBe(12);
  });

  it("reads no more of a still source whose every row is marked than of one with no marks", async () => {
    const plain = new CountedSource(items(1000), t => t, 20);
    await changeAsync(() => host.source.set(plain));
    await scrollAsync(0);
    const keys = items(1000).map(t => `${t}-marked`);
    const marked = new CountedSource(keys, t => t, 20);
    await changeAsync(() => {
      host.ends.set(new Map(keys.map(t => [t, "folded"] as const)));
      host.source.set(marked);
    });
    await scrollAsync(0);

    expect([plain.reads > 0, marked.reads]).toEqual([true, plain.reads]);
  });

  it("does nothing outside a list's row", () => {
    expect(DomFixture.one(root(), ".outside").getAttribute("nolVirtualRowEnd")).toBe("folded");
  });
});
