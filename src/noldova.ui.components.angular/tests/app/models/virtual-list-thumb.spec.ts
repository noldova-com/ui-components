/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualListThumb } from "../../../src/app/models/virtual-list-thumb";

describe("VirtualListThumb", () => {
  it("puts its middle where the scroll position is, as long as its share of the rows and never shorter than a browser draws it", () => {
    const short = new VirtualListThumb(300, 1_200, 0, 0);
    const long = new VirtualListThumb(300, 100_000, 0, 0);

    expect([0, 450, 900].map(t => short.middleAt(t))).toEqual([37.5, 150, 262.5]);
    expect([0, 49_850, 99_700].map(t => long.middleAt(t))).toEqual([10, 150, 290]);
  });

  it("stays on its track when the rows fit in the view", () => {
    expect(new VirtualListThumb(300, 300, 0, 0).middleAt(0)).toBe(150);
  });

  it.each([[138, true], [150, true], [162, true], [137, false], [163, false]])("pressed at %i with its middle at 150 is dragged by the first step: %s", (press, isDragged) => {
    expect(new VirtualListThumb(300, 100_000, 49_850, press).move(4)).toBe(isDragged);
  });

  it("isn't dragged by a press beside it that scrolls by pages", () => {
    const thumb = new VirtualListThumb(300, 100_000, 0, 200);

    expect([262, 262, 300, -300].map(t => thumb.move(t))).toEqual([false, false, false, false]);
  });

  it("isn't dragged by one jump to a press beside it, and is by the next long step", () => {
    const thumb = new VirtualListThumb(300, 100_000, 0, 200);

    expect([60_000, 10, -400, 10].map(t => thumb.move(t))).toEqual([false, false, true, true]);
  });
});
