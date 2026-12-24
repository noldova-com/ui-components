/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualLightRowEnd } from "../../../src/app/models/virtual-light-row-end";
import { VirtualLightRows } from "../../../src/app/models/virtual-light-rows";
import { VirtualRowLight } from "../../../src/app/models/virtual-row-light";
import { TestTimeSource } from "../../fixtures/test-time-source";

describe("VirtualLightRows", () => {
  let time: TestTimeSource;
  let rows: VirtualLightRows;

  function scroll(moved: number, times: number): void {
    for (let step = 0; step < times; step++) {
      time.advance(10);
      rows.scroll(moved);
    }
  }

  function drag(moved: number, milliseconds: number): void {
    time.advance(milliseconds);
    rows.drag(moved);
  }

  function light(end: string | null = null): VirtualRowLight {
    return new VirtualRowLight(document.createElement("div"), end);
  }

  beforeEach(() => {
    time = new TestTimeSource();
    rows = new VirtualLightRows(time, t => t.toReversed(), () => false);
  });

  it("draws a new row light only after a third step faster than 10px a millisecond, and goes on until the pace is slower than 4px", () => {
    scroll(101, 2);
    const second = rows.draw("a", 0, null, true, light);
    scroll(101, 1);
    const third = rows.draw("a", 0, null, true, light);
    const old = rows.draw("b", 1, null, false, light);
    scroll(40, 8);
    const between = rows.draw("c", 2, null, true, light);
    scroll(39, 8);

    expect([second, !Object.isNull(third), old, !Object.isNull(between), rows.draw("d", 3, null, true, light), time.frameCount]).toEqual([null, true, null, true, null, 1]);
  });

  it("starts a new scroll after a rest, so one long step then draws nothing light", () => {
    scroll(2_000, 3);
    const before = rows.draw("a", 0, null, true, light);
    time.advance(100);
    for (let frame = 0; frame < 3; frame++)
      time.runFrames();
    scroll(2_000, 1);

    expect([!Object.isNull(before), rows.draw("b", 1, null, true, light)]).toEqual([true, null]);
  });

  it("draws light from one fast step of a held scrollbar once its drag was fast, and from no step slower than 10px a millisecond", () => {
    const isLight = (key: string): boolean => !Object.isNull(rows.draw(key, 0, null, true, light));
    rows.startDrag();
    const shown: boolean[] = [];
    for (const moved of [2_000, 2_000, 2_000]) {
      drag(moved, 10);
      shown.push(isLight(`start ${shown.length}`));
    }
    rows.slow();
    drag(-100, 10);
    shown.push(isLight("turned slowly"));
    drag(101, 10);
    shown.push(isLight("turned fast"));
    rows.slow();
    drag(-200, 0);
    shown.push(isLight("at once"));
    drag(1_001, 5_000);
    shown.push(isLight("rested"));

    expect(shown).toEqual([false, false, true, false, true, false, true]);
  });

  it("asks a newly pressed scrollbar for a fast drag again", () => {
    rows.startDrag();
    for (let step = 0; step < 3; step++)
      drag(2_000, 10);
    rows.slow();
    rows.startDrag();
    drag(-2_000, 10);

    expect(rows.draw("a", 0, null, true, light)).toBeNull();
  });

  it("counts no step before the press as part of a drag, so a jump the same way after a fast scroll draws nothing light, nor does the next", () => {
    scroll(2_000, 3);
    rows.slow();
    rows.startDrag();
    const shown: (VirtualRowLight | null)[] = [];
    for (const key of ["first", "second"]) {
      drag(2_000, 10);
      shown.push(rows.draw(key, 0, null, true, light));
    }

    expect(shown).toEqual([null, null]);
  });

  it("starts a new scroll after its end, however long ago the last step was", () => {
    scroll(200, 3);
    rows.end();
    time.advance(5_000);
    scroll(200, 3);

    expect(rows.draw("a", 0, null, true, light)).not.toBeNull();
  });

  it("asks for a frame only while a row is light, and fills four a frame in the order it is given", () => {
    rows.slow();
    const none = time.frameCount;
    scroll(200, 3);
    for (const key of ["a", "b", "c", "d", "e"])
      rows.draw(key, 0, null, true, light);
    rows.slow();
    time.runFrames();
    const first = [rows.keys, rows.revision(), time.frameCount];
    time.runFrames();

    expect([none, first, [rows.keys, rows.revision(), time.frameCount]]).toEqual([0, [["a"], 1, 1], [[], 2, 0]]);
  });

  it("tells the ends of the rows that are light and of the ones that were until the last render, once", () => {
    scroll(200, 3);
    rows.draw("a", 0, null, true, () => light("folded"));
    rows.draw("b", 1, "folded", true, light);
    rows.draw("c", 2, null, true, light);
    rows.draw("c", 3, null, false, () => null);
    const isFilled = [rows.fill(["a", "z"]), rows.fill(["a"])];
    const held = [rows.endOf("a"), rows.endOf("b"), rows.endOf("z")];

    expect(isFilled).toEqual([true, false]);
    expect(held).toEqual([new VirtualLightRowEnd("a", "folded", false), new VirtualLightRowEnd("b", null, true), null]);
    expect(rows.takeEnds()).toEqual([new VirtualLightRowEnd("c", null, false), new VirtualLightRowEnd("a", "folded", false), new VirtualLightRowEnd("b", null, true)]);
    expect([rows.takeEnds(), rows.endOf("a")]).toEqual([[new VirtualLightRowEnd("b", null, true)], null]);
  });

  it("lets go of the rows no longer drawn", () => {
    scroll(200, 3);
    rows.draw("a", 0, null, true, light);
    rows.draw("b", 1, null, true, light);
    rows.keep(new Set(["b"]));

    expect(rows.keys).toEqual(["b"]);
  });
});
