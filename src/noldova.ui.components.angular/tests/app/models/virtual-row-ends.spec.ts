/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualRowEnds } from "../../../src/app/models/virtual-row-ends";

describe("VirtualRowEnds", () => {
  it("changes its revision only when a key's end changes, and tells each changed key once", () => {
    const ends = new VirtualRowEnds();
    const owner = {};
    const revisions = [ends.revision()];
    ends.mark("a", owner, "folded");
    revisions.push(ends.revision());
    ends.mark("a", owner, "folded");
    revisions.push(ends.revision());

    expect([revisions, ends.takeChanged(), ends.takeChanged(), ends.of("a")]).toEqual([[0, 1, 1], ["a"], [], "folded"]);
  });

  it("drops a key with no mark left, keeps an unrendered row's end when its last mark leaves, and forgets it when the row renders again unmarked", () => {
    const ends = new VirtualRowEnds();
    const first = {};
    const second = {};
    ends.render(new Set(["a", "b"]));
    ends.mark("a", first, "folded");
    ends.release("a", first);
    const released = [ends.of("a"), ends.size];
    ends.mark("b", first, "folded");
    ends.mark("b", second, null);
    ends.render(new Set(["c"]));
    ends.release("b", second);
    ends.release("b", first);
    const kept = ends.of("b");
    ends.render(new Set(["b"]));
    ends.settle();

    expect([released, kept, ends.of("b"), ends.size]).toEqual([[null, 0], "folded", null, 0]);
  });

  it("retires at the second new source the ends of keys no row of the first new source showed, and keeps the ones it showed and the marked ones", () => {
    const ends = new VirtualRowEnds();
    const owner = {};
    ends.render(new Set(["a", "b", "c"]));
    for (const key of ["a", "b", "c"])
      ends.mark(key, owner, "folded");
    ends.render(new Set(["c"]));
    ends.release("a", owner);
    ends.release("b", owner);
    ends.renew();
    const renewed = ends.size;
    ends.of("a");
    ends.renew();

    expect([renewed, ends.size, ends.of("a"), ends.of("b"), ends.of("c")]).toEqual([3, 2, "folded", null, "folded"]);
  });
});
