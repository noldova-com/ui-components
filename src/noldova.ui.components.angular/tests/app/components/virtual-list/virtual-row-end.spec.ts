/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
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

@Component({
  imports: [VirtualListComponent, VirtualRowDirective, VirtualRowEndDirective],
  template: `
    <nol-virtual-list label="Lines" [kind]="feed" [source]="source()">
      <ng-template [nolVirtualRow]="source()" [nolVirtualRowHidden]="isHidden" let-item let-previousEnd="previousEnd">
        <div class="line" [attr.data-line]="item" [attr.data-previous]="previousEnd" [class.spaced]="previousEnd === 'folded'" [nolVirtualRowEnd]="endOf(item)">{{ item }}</div>
      </ng-template>
    </nol-virtual-list>
    <span class="outside" nolVirtualRowEnd="folded"></span>
  `,
  styles: "nol-virtual-list { width: 400px; height: 300px; } .line { height: 20px; } .line.spaced { padding-block-start: 12px; }"
})
class RowEndHostComponent {
  protected readonly feed: VirtualListKind = VirtualListKind.Feed;
  public readonly ends: WritableSignal<ReadonlyMap<string, string>> = signal(new Map<string, string>());
  public readonly hidden: WritableSignal<string | null> = signal(null);
  public readonly source: WritableSignal<ArrayVirtualListSource<string>> = signal(RowEndHostComponent.sourceOf(["a", "b", "c", "d", "e", "f"]));
  protected readonly isHidden = (item: string): boolean => item === this.hidden();

  public static sourceOf(items: readonly string[]): ArrayVirtualListSource<string> {
    return new ArrayVirtualListSource(items, t => t, 20);
  }

  protected endOf(item: string): string | null {
    return this.ends().get(item) ?? null;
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

  it("gives a row the end the row before it marks, and none to the first row or a row after an unmarked or hidden one", async () => {
    await markAsync([["a", "folded"], ["c", "line"], ["d", "folded"]]);
    const marked = previousOf(["a", "b", "c", "d", "e", "f"]);
    host.hidden.set("d");
    await settleAsync();

    expect(marked).toEqual([null, "folded", null, "line", "folded", null]);
    expect(previousOf(["a", "b", "c", "e", "f"])).toEqual([null, "folded", null, null, null]);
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

  it("does nothing outside a list's row", () => {
    expect(DomFixture.one(root(), ".outside").getAttribute("nolVirtualRowEnd")).toBe("folded");
  });
});
