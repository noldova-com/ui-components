/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { DomFixture } from "./dom.fixture";
import { RenderedFrameFixture } from "./rendered-frame.fixture";
import { VirtualListShown } from "./virtual-list-shown";

export class VirtualListViewFixture {
  // The label of the first row whose box reaches into the list's view, and how far above the view's top that box starts, in whole pixels.
  public static firstInView(host: HTMLElement): string {
    const top = DomFixture.one(host, ".nol-virtual-list-viewport").getBoundingClientRect().top;
    const shown = [...host.querySelectorAll<HTMLElement>("[role=option], [role=article]")].filter(t => t.getBoundingClientRect().bottom > top)
      .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
    const first = shown.at(0);
    return Object.isUndefined(first) ? "none" : `${first.querySelector(".label")?.textContent ?? "?"} ${Math.round(top - first.getBoundingClientRect().top)}`;
  }

  // The label of the list's selected row, or null while none is selected.
  public static selectedLabel(host: HTMLElement): string | null {
    return host.querySelector("[aria-selected=true] .label")?.textContent ?? null;
  }

  // Expects an option's fill to stand the given distance from both of the list's sides, and its label the given distance from the list's start side.
  public static expectSides(list: HTMLElement, option: HTMLElement, highlight: number, content: number): void {
    const box = list.getBoundingClientRect();
    const row = option.getBoundingClientRect();
    AppearanceFixture.expectPixels(row.left - box.left, highlight);
    AppearanceFixture.expectPixels(box.right - row.right, highlight);
    AppearanceFixture.expectPixels(DomFixture.one(option, ".label").getBoundingClientRect().left - box.left, content);
  }

  // The height a row of the given height takes in the list under the theme: the row and the gap below it, `--nol-space-1`.
  public static slot(row: number): number {
    return row + AppearanceFixture.measureLook("space-1");
  }

  // What the list's view shows now.
  public static shown(host: HTMLElement): VirtualListShown {
    return new VirtualListShown(VirtualListViewFixture.firstInView(host), VirtualListViewFixture.selectedLabel(host));
  }

  // Takes the page out of the document and puts it back where it was the given number of frames later, then reads what the list's view shows in the
  // task that put it back, before the browser paints.
  public static async putBackAsync(page: HTMLElement, frames: number): Promise<VirtualListShown> {
    const parent = page.parentNode;
    if (Object.isNull(parent))
      throw new Error("The page has no parent.");
    const next = page.nextSibling;
    page.remove();
    for (let frame = 0; frame < frames; frame++)
      await RenderedFrameFixture.nextAsync();
    parent.insertBefore(page, next);
    return VirtualListViewFixture.shown(page);
  }
}
