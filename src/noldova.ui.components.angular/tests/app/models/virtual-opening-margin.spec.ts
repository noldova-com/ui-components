/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualOpeningMargin } from "../../../src/app/models/virtual-opening-margin";
import { TestTimeSource } from "../../fixtures/test-time-source";

describe("VirtualOpeningMargin", () => {
  let time: TestTimeSource;
  let isOn: boolean;
  let filled: number;
  let grown: number;
  let margin: VirtualOpeningMargin;

  beforeEach(() => {
    time = new TestTimeSource();
    isOn = true;
    filled = 0;
    grown = 0;
    margin = new VirtualOpeningMargin(time, () => isOn, () => filled++, () => grown++);
  });

  it("holds nothing back and waits for no frame while it is off", () => {
    isOn = false;
    margin.start();
    margin.fill();

    expect([margin.isWhole, margin.of(600, false), time.frameCount, filled]).toEqual([true, 600, 0, 0]);
  });

  it("holds nothing back when it is turned on after it started while it was off", () => {
    isOn = false;
    margin.start();
    isOn = true;
    margin.start();

    expect([margin.isWhole, margin.of(600, false), time.frameCount, filled]).toEqual([true, 600, 0, 0]);
  });

  it("holds all of a distance back at first, then lets 150px more through in each frame, until the fourth lets every distance through, and has each frame's rows drawn", () => {
    const parts = [margin.of(600, false)];
    margin.start();
    margin.start();
    const waiting = time.frameCount;
    while (time.frameCount > 0) {
      time.runFrames();
      parts.push(margin.of(3_600, false));
    }

    expect([waiting, parts, margin.isWhole, filled, grown]).toEqual([1, [0, 150, 300, 450, 3_600], true, 1, 4]);
  });

  it("holds back none of the 120px a list follows its end within on the side of its latest row", () => {
    const parts = [margin.of(100, true), margin.of(600, true)];
    margin.start();
    time.runFrames();
    parts.push(margin.of(600, true));

    expect(parts).toEqual([100, 120, 150]);
  });

  it("lets everything through at once when it is filled, tells so once, and waits for no frame after it", () => {
    margin.start();
    time.runFrames();
    margin.fill();
    margin.fill();
    margin.start();

    expect([margin.of(600, false), margin.isWhole, time.frameCount, filled]).toEqual([600, true, 0, 1]);
  });

  it("holds all of a distance back again once it starts over, whether it had let everything through or not, and drops the frame it waited for", () => {
    margin.start();
    time.runFrames();
    margin.restart();
    const inTheMiddle = [margin.of(600, false), time.frameCount];
    margin.start();
    margin.fill();
    margin.restart();
    margin.start();

    expect([inTheMiddle, margin.of(600, false), time.frameCount]).toEqual([[0, 0], 0, 1]);
  });

  it("leaves no frame waiting once it is ended", () => {
    margin.end();
    margin.start();
    margin.end();

    expect([time.frameCount, margin.of(600, false), filled]).toEqual([0, 0, 0]);
  });
});
