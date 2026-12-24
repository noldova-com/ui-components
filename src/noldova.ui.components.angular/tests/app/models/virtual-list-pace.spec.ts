/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualListPace } from "../../../src/app/models/virtual-list-pace";

describe("VirtualListPace", () => {
  let pace: VirtualListPace;

  beforeEach(() => {
    pace = new VirtualListPace();
  });

  it("reaches 1.2 of a first step, and nothing beyond a first step longer than 3,000px", () => {
    expect([pace.take(1000, 5000), new VirtualListPace().take(3000, 5000), new VirtualListPace().take(3001, 5000)]).toEqual([1200, 3600, 0]);
  });

  it("reaches what the pace covers in the slowest of the last steps, up or down", () => {
    const reach = [pace.take(-400, 5000), pace.take(-800, 5020), pace.take(-400, 5030)];

    expect(reach.map(t => Math.round(t))).toEqual([480, 960, 960]);
  });

  it("reaches 3,600px at most, also after steps longer than 3,000px", () => {
    expect([pace.take(4000, 5000), pace.take(4000, 5040), pace.take(9000, 5100)]).toEqual([0, 3600, 3600]);
  });

  it("tells the latest step's speed alone, without the rest before it, and none for a step that came at the moment of the one before", () => {
    const speedAfter = (moved: number, at: number): number | null => {
      pace.take(moved, at);
      return pace.latestSpeed;
    };

    expect([speedAfter(400, 5000), speedAfter(-300, 5020), speedAfter(500, 5020), speedAfter(2000, 9000)]).toEqual([4, 15, null, 20]);
  });

  it("takes a long step as a jump again once the scroll turned round or rested, and not for a slow step", () => {
    const turned = [pace.take(4000, 5000), pace.take(4000, 5040), pace.take(-4000, 5080)];
    const slow = pace.take(-4000, 6080);
    pace.rest();
    const rested = [pace.speed, pace.take(-4000, 6090)];

    expect([turned, slow, rested]).toEqual([[0, 3600, 0], 3600, [null, 0]]);
  });

  it("forgets a slow step after eight more, and takes steps that came at one moment by their length alone", () => {
    pace.take(100, 5000);
    pace.take(100, 5100);
    const after = Array.from({ length: 8 }, (_, t) => Math.round(pace.take(100, 5110 + t * 10)));

    const atOnce = new VirtualListPace();
    atOnce.take(1000, 5000);

    expect([after.at(0), after.at(-1), atOnce.take(1000, 5000)]).toEqual([218, 120, 1200]);
  });

  it("tells its speed once two steps followed a first one, up or down, and none after a turn or for steps that came at one moment", () => {
    const speeds = [5000, 5010, 5020].map(t => {
      pace.take(-100, t);
      return pace.speed;
    });
    pace.take(100, 5030);
    const atOnce = new VirtualListPace();
    for (let step = 0; step < 3; step++)
      atOnce.take(100, 0);

    expect([speeds, pace.speed, atOnce.speed]).toEqual([[null, null, 10], null, null]);
  });
});
