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
    const reach = [-400, -800, -400].map((t, index) => Math.round(pace.take(t, 5000 + [0, 20, 30][index]!)));

    expect(reach).toEqual([480, 960, 960]);
  });

  it("reaches 3,600px at most, also after steps longer than 3,000px", () => {
    expect([pace.take(4000, 5000), pace.take(4000, 5040), pace.take(9000, 5100)]).toEqual([0, 3600, 3600]);
  });

  it("takes a long step as a jump again once the scroll turned round or no step came for longer than 200 ms", () => {
    const turned = [pace.take(4000, 5000), pace.take(4000, 5040), pace.take(-4000, 5080)];
    const rested = [pace.take(-4000, 5280), pace.take(-4000, 5481)];

    expect([turned, rested]).toEqual([[0, 3600, 0], [3600, 0]]);
  });

  it("forgets a slow step after eight more, and takes steps that came at one moment by their length alone", () => {
    pace.take(100, 5000);
    pace.take(100, 5100);
    const after = Array.from({ length: 8 }, (_, t) => Math.round(pace.take(100, 5110 + t * 10)));

    const atOnce = new VirtualListPace();
    atOnce.take(1000, 5000);

    expect([after[0]! > 120, after.at(-1), atOnce.take(1000, 5000)]).toEqual([true, 120, 1200]);
  });
});
