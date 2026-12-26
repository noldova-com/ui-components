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

  it.each([[140, true], [150, true], [159, true], [139, false], [160, false]])("pressed at %i with its middle at 150 is dragged by the first step: %s", (press, isDragged) => {
    expect(new VirtualListThumb(300, 100_000, 49_850, press).move(4)).toBe(isDragged);
  });

  it.each([[76, 0], [75, 0], [224, 900]])("isn't dragged by a page or a jump from a press at %i, right beside the thumb of 75px, with the view at %i", (press, top) => {
    expect([90, 600].map(t => new VirtualListThumb(300, 1_200, top, press).move(t))).toEqual([false, false]);
  });

  it("isn't dragged by a press beside it that scrolls by pages", () => {
    const thumb = new VirtualListThumb(300, 100_000, 0, 200);

    expect([262, 262, 300, -300].map(t => thumb.move(t))).toEqual([false, false, false, false]);
  });

  it("isn't dragged by one jump to a press beside it, and is by the next long step", () => {
    const thumb = new VirtualListThumb(300, 100_000, 0, 200);

    expect([60_000, 10, -400, 10].map(t => thumb.move(t))).toEqual([false, false, true, true]);
  });

  it("is taken from a press on it, and from a press beside it only once it is dragged", () => {
    const pressed = new VirtualListThumb(300, 100_000, 0, 5);
    const beside = new VirtualListThumb(300, 100_000, 0, 200);
    const before = beside.isTaken;
    beside.move(60_000);
    beside.move(400);

    expect([pressed.isTaken, before, beside.isTaken]).toEqual([true, false, true]);
  });

  it("is neither taken nor dragged by a press that can't drag it, nor where all rows fit in the view", () => {
    const touched = new VirtualListThumb(300, 100_000, 0, 5, false);
    const whole = new VirtualListThumb(300, 300, 0, 150);

    expect([touched.isTaken, ...[4, 60_000, 400].map(t => touched.move(t))]).toEqual([false, false, false, false]);
    expect([whole.isTaken, whole.move(4)]).toEqual([false, false]);
  });
});
