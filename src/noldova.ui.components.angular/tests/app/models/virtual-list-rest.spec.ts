/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualListRest } from "../../../src/app/models/virtual-list-rest";
import { TestTimeSource } from "../../fixtures/test-time-source";

describe("VirtualListRest", () => {
  let time: TestTimeSource;
  let isMoved: boolean;
  let rested: number;
  let rest: VirtualListRest;

  beforeEach(() => {
    time = new TestTimeSource();
    isMoved = false;
    rested = 0;
    rest = new VirtualListRest(time, 100, () => isMoved, () => rested++);
  });

  it("rests only once three frames showed no move after the wait, however long each of them takes", () => {
    rest.wait();
    time.runFrames();
    time.advance(99);
    const waiting = [time.timerCount, time.frameCount];
    const seen = [1, 5_000, 5_000].map(t => {
      time.advance(t);
      time.runFrames();
      return rested;
    });

    expect([waiting, seen, time.timerCount, time.frameCount]).toEqual([[1, 0], [0, 0, 1], 0, 0]);
  });

  it("waits from the start again when the view moved, at the end of the wait or in a frame, and when it is asked to", () => {
    isMoved = true;
    rest.wait();
    time.advance(100);
    const atEnd = [time.timerCount, time.frameCount];
    isMoved = false;
    time.advance(100);
    time.runFrames();
    isMoved = true;
    time.runFrames();
    const inFrame = [time.timerCount, time.frameCount];
    isMoved = false;
    time.advance(100);
    time.runFrames();
    rest.wait();

    expect([atEnd, inFrame, [time.timerCount, time.frameCount], rested]).toEqual([[1, 0], [1, 0], [1, 0], 0]);
  });

  it("leaves nothing waiting once it is ended, in the wait and between its frames", () => {
    rest.end();
    rest.wait();
    rest.end();
    const waited = time.timerCount;
    rest.wait();
    time.advance(100);
    rest.end();
    time.advance(1_000);
    time.runFrames();

    expect([waited, time.timerCount, time.frameCount, rested]).toEqual([0, 0, 0, 0]);
  });
});
