/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualListReadAhead } from "../../../src/app/models/virtual-list-read-ahead";

describe("VirtualListReadAhead", () => {
  let ahead: VirtualListReadAhead;

  beforeEach(() => {
    ahead = new VirtualListReadAhead();
  });

  it("reads as far as the scroll passes in 0.8 seconds, from the least distance to the most", () => {
    const distances = [5, 30, 100].map(speed => {
      ahead.take(null);
      ahead.take(speed);
      return ahead.distance(8000, 48000);
    });

    expect(distances).toEqual([8000, 24000, 48000]);
  });

  it("keeps to the least where the most is below it, and to 0 for a negative one", () => {
    ahead.take(100);

    expect([ahead.distance(8000, 0), ahead.distance(8000, 7999), ahead.distance(-100, 0)]).toEqual([8000, 8000, 0]);
  });

  it("only grows while a scroll goes on, and takes the next scroll's own once its speed is known", () => {
    const distances = [20, 40, 1, null, 25].map(speed => {
      ahead.take(speed);
      return ahead.distance(8000, 48000);
    });

    expect(distances).toEqual([16000, 32000, 32000, 32000, 20000]);
  });

  it("forgets the scroll when it starts again", () => {
    ahead.take(40);
    ahead.restart();
    const restarted = ahead.distance(8000, 48000);
    ahead.take(20);

    expect([restarted, ahead.distance(8000, 48000)]).toEqual([8000, 16000]);
  });
});
