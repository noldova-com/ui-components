/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { OverlayAlignment } from "../../../src/app/enums/overlay-alignment";
import { OverlayAnchoring } from "../../../src/app/models/overlay-anchoring";
import { OverlayBounds } from "../../../src/app/models/overlay-bounds";
import type { OverlayPlacement } from "../../../src/app/models/overlay-placement";
import { OverlaySide } from "../../../src/app/models/overlay-side";

class ClearSide {
  public constructor(public readonly name: string, public readonly isRightToLeft: boolean, public readonly side: OverlaySide, public readonly edges: readonly number[]) {
  }
}

describe("OverlayBounds", () => {
  const bounds = new OverlayBounds(43, 1432, 856, 8);

  function anchor(left: number, top: number, width: number = 24, height: number = 24): DOMRect {
    return new DOMRect(left, top, width, height);
  }

  function inside(placement: OverlayPlacement, width: number, height: number): boolean {
    const shown = placement.maxHeight ?? height;
    return placement.left >= bounds.left && placement.left + width <= bounds.right && placement.top >= bounds.top && placement.top + shown <= bounds.bottom;
  }

  it("keeps its edges", () => {
    expect([bounds.top, bounds.right, bounds.bottom, bounds.left, bounds.isRightToLeft]).toEqual([43, 1432, 856, 8, false]);
  });

  for (const { name, isRightToLeft, side, edges } of [
    new ClearSide("above", false, OverlaySide.above, [300, 1432, 856, 8]),
    new ClearSide("below", false, OverlaySide.below, [43, 1432, 400, 8]),
    new ClearSide("before", false, OverlaySide.start, [43, 1432, 856, 200]),
    new ClearSide("after", false, OverlaySide.end, [43, 500, 856, 8]),
    new ClearSide("before, in a right-to-left layout,", true, OverlaySide.start, [43, 500, 856, 8]),
    new ClearSide("after, in a right-to-left layout,", true, OverlaySide.end, [43, 1432, 856, 200])
  ])
    it(`gives the bounds without what lies ${name} an area, and never wider ones`, () => {
      const whole = new OverlayBounds(43, 1432, 856, 8, isRightToLeft);

      const clear = whole.clearOf(side, new DOMRect(200, 300, 300, 100));
      const same = whole.clearOf(side, new DOMRect(0, 0, 2000, 2000));

      expect([clear.top, clear.right, clear.bottom, clear.left, clear.isRightToLeft]).toEqual([...edges, isRightToLeft]);
      expect([same.top, same.right, same.bottom, same.left]).toEqual([43, 1432, 856, 8]);
    });

  it("puts the start and end sides and edges on the right and left in a right-to-left layout", () => {
    const mirrored = new OverlayBounds(43, 1432, 856, 8, true);
    const target = anchor(400, 400, 100, 24);

    const above = mirrored.place(target, 60, 20, new OverlayAnchoring(OverlaySide.above, OverlayAlignment.Center, 8));
    const below = mirrored.place(target, 60, 20, new OverlayAnchoring(OverlaySide.below, OverlayAlignment.Start, 8, 4));
    const belowEnd = mirrored.place(target, 60, 20, new OverlayAnchoring(OverlaySide.below, OverlayAlignment.End, 8));
    const end = mirrored.place(target, 60, 20, new OverlayAnchoring(OverlaySide.end, OverlayAlignment.Start, 8, -5));
    const start = mirrored.place(target, 60, 20, new OverlayAnchoring(OverlaySide.start, OverlayAlignment.End, 8));

    expect(mirrored.isRightToLeft).toBe(true);
    expect([above.side, above.left, above.top]).toEqual([OverlaySide.above, 420, 372]);
    expect([below.side, below.left, below.top]).toEqual([OverlaySide.below, 436, 432]);
    expect([belowEnd.side, belowEnd.left]).toEqual([OverlaySide.below, 400]);
    expect([end.side, end.left, end.top]).toEqual([OverlaySide.end, 332, 395]);
    expect([start.side, start.left, start.top]).toEqual([OverlaySide.start, 508, 404]);
  });

  for (const [name, target, side] of [
    ["the left edge", anchor(8, 400), OverlaySide.end],
    ["the right edge", anchor(1408, 400), OverlaySide.start]
  ] as const)
    it(`flips an overlay anchored at ${name} to its other side in a right-to-left layout`, () => {
      const mirrored = new OverlayBounds(43, 1432, 856, 8, true);
      const placement = mirrored.place(target, 200, 120, new OverlayAnchoring(side, OverlayAlignment.Center, 8));

      expect(placement.side).toBe(side.opposite);
      expect(placement.left).toBe(side === OverlaySide.end ? 40 : 1200);
    });

  it("places on the preferred side a gap away, centered or aligned to an edge with a cross offset", () => {
    const target = anchor(400, 400, 100, 24);

    const above = bounds.place(target, 60, 20, new OverlayAnchoring(OverlaySide.above, OverlayAlignment.Center, 8));
    const below = bounds.place(target, 60, 20, new OverlayAnchoring(OverlaySide.below, OverlayAlignment.Start, 8, 4));
    const end = bounds.place(target, 60, 20, new OverlayAnchoring(OverlaySide.end, OverlayAlignment.Start, 8, -5));
    const start = bounds.place(target, 60, 20, new OverlayAnchoring(OverlaySide.start, OverlayAlignment.End, 8));

    expect([above.side, above.left, above.top, above.maxHeight]).toEqual([OverlaySide.above, 420, 372, null]);
    expect([below.side, below.left, below.top]).toEqual([OverlaySide.below, 404, 432]);
    expect([end.side, end.left, end.top]).toEqual([OverlaySide.end, 508, 395]);
    expect([start.side, start.left, start.top]).toEqual([OverlaySide.start, 332, 404]);
  });

  for (const [name, target, side] of [
    ["the top-left corner", anchor(8, 43), OverlaySide.above],
    ["the top-right corner", anchor(1408, 43), OverlaySide.above],
    ["the bottom-left corner", anchor(8, 832), OverlaySide.below],
    ["the bottom-right corner", anchor(1408, 832), OverlaySide.below],
    ["the left edge", anchor(8, 400), OverlaySide.start],
    ["the right edge", anchor(1408, 400), OverlaySide.end]
  ] as const)
    it(`flips and clamps an overlay anchored at ${name} into its edges`, () => {
      const placement = bounds.place(target, 200, 120, new OverlayAnchoring(side, OverlayAlignment.Center, 8));

      expect(placement.side).toBe(side.opposite);
      expect(inside(placement, 200, 120)).toBe(true);
    });

  it("keeps an overlay anchored inside a chrome band out of that band", () => {
    const placement = bounds.place(anchor(400, 2), 120, 20, new OverlayAnchoring(OverlaySide.above, OverlayAlignment.Center, 8));

    expect(placement.side).toBe(OverlaySide.below);
    expect(placement.top).toBe(43);
  });

  it("lets an overlay that covers its anchor by a negative gap reach as far toward each edge as the anchor does, and keeps one a zero gap away out of the band", () => {
    const field = anchor(400, 4, 300, 32);
    const over = bounds.place(field, 600, 400, new OverlayAnchoring(OverlaySide.below, OverlayAlignment.Center, -32));
    const below = bounds.place(field, 600, 400, new OverlayAnchoring(OverlaySide.below, OverlayAlignment.Center, 0));
    const low = bounds.place(anchor(400, 862, 40, 20), 300, 200, new OverlayAnchoring(OverlaySide.above, OverlayAlignment.Start, -20));
    const start = bounds.place(anchor(2, 400, 30, 24), 200, 120, new OverlayAnchoring(OverlaySide.end, OverlayAlignment.Start, -30));
    const end = bounds.place(anchor(1410, 400, 30, 24), 200, 120, new OverlayAnchoring(OverlaySide.start, OverlayAlignment.Start, -30));

    expect([over.side, over.left, over.top, over.maxHeight]).toEqual([OverlaySide.below, 250, 4, null]);
    expect([below.side, below.top]).toEqual([OverlaySide.below, 43]);
    expect([low.side, low.top, low.top + 200]).toEqual([OverlaySide.above, 682, 882]);
    expect([start.side, start.left, end.side, end.left + 200]).toEqual([OverlaySide.end, 2, OverlaySide.start, 1440]);
  });

  it("lifts an overlay anchored low, in or just above the status bar, clear of the bottom edge", () => {
    const inBand = bounds.place(anchor(1380, 862, 40, 20), 300, 200, new OverlayAnchoring(OverlaySide.above, OverlayAlignment.End, 8));
    const low = bounds.place(anchor(400, 820), 200, 300, new OverlayAnchoring(OverlaySide.below, OverlayAlignment.Start, 8));

    expect([inBand.side, inBand.left, inBand.top, inBand.maxHeight]).toEqual([OverlaySide.above, 1120, 654, null]);
    expect([low.side, low.top, low.maxHeight]).toEqual([OverlaySide.above, 512, null]);
    expect(inside(low, 200, 300)).toBe(true);
  });

  it("puts a tooltip too wide for either side of its anchor below it, or above it when there is no room below, before overlapping it", () => {
    const row = anchor(600, 400, 300, 26);
    const low = anchor(600, 820, 300, 26);

    const below = bounds.place(row, 700, 30, new OverlayAnchoring(OverlaySide.end, OverlayAlignment.Center, 8));
    const above = bounds.place(low, 700, 30, new OverlayAnchoring(OverlaySide.end, OverlayAlignment.Center, 8));
    const tall = bounds.place(anchor(700, 400, 30, 26), 30, 600, new OverlayAnchoring(OverlaySide.above, OverlayAlignment.Center, 8));

    expect([below.side, below.left, below.top]).toEqual([OverlaySide.below, 400, 434]);
    expect([above.side, above.top]).toEqual([OverlaySide.above, 782]);
    expect([tall.side, tall.left]).toEqual([OverlaySide.end, 738]);
  });

  it("gives a menu taller than the window the side with more room and limits its height to that room", () => {
    const short = new OverlayBounds(43, 1432, 392, 8);

    const fromTop = short.place(anchor(100, 60), 200, 500, new OverlayAnchoring(OverlaySide.below, OverlayAlignment.Start, 8));
    const fromBottom = short.place(anchor(100, 340), 200, 500, new OverlayAnchoring(OverlaySide.below, OverlayAlignment.Start, 8));

    expect([fromTop.side, fromTop.top, fromTop.maxHeight]).toEqual([OverlaySide.below, 92, 300]);
    expect([fromBottom.side, fromBottom.top, fromBottom.maxHeight]).toEqual([OverlaySide.above, 43, 289]);
  });

  it("keeps a drop-down list that may not cross on its field's below or above side, capping its height to the larger room, where one that may cross opens beside the field", () => {
    const short = new OverlayBounds(43, 1432, 392, 8);
    const field = anchor(100, 200, 200, 26);

    const crossing = short.place(field, 200, 300, new OverlayAnchoring(OverlaySide.below, OverlayAlignment.Start, 0));
    const kept = short.place(field, 200, 300, new OverlayAnchoring(OverlaySide.below, OverlayAlignment.Start, 0, 0, false));
    const low = short.place(anchor(100, 330, 200, 26), 200, 250, new OverlayAnchoring(OverlaySide.below, OverlayAlignment.Start, 0, 0, false));

    expect([crossing.side, crossing.left, crossing.top, crossing.maxHeight]).toEqual([OverlaySide.end, 300, 92, null]);
    expect([kept.side, kept.left, kept.top, kept.maxHeight]).toEqual([OverlaySide.below, 100, 226, 166]);
    expect([low.side, low.left, low.top, low.maxHeight]).toEqual([OverlaySide.above, 100, 80, null]);
  });

  it("flips a submenu at the right edge to the menu's other side, aligned with its row, and drops one wider than both sides below its row", () => {
    const row = anchor(1250, 300, 170, 26);

    const flipped = bounds.place(row, 160, 120, new OverlayAnchoring(OverlaySide.end, OverlayAlignment.Start, 0, -5));
    const crowded = bounds.place(anchor(500, 300, 450, 26), 1000, 120, new OverlayAnchoring(OverlaySide.end, OverlayAlignment.Start, 0, -5));
    const tall = bounds.place(row, 160, 1200, new OverlayAnchoring(OverlaySide.end, OverlayAlignment.Start, 0, -5));

    expect([flipped.side, flipped.left, flipped.top]).toEqual([OverlaySide.start, 1090, 295]);
    expect([crowded.side, crowded.left, crowded.top]).toEqual([OverlaySide.below, 432, 326]);
    expect([tall.top, tall.maxHeight]).toEqual([43, 813]);
  });
});
