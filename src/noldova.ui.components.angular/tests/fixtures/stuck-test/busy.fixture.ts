/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { it } from "vitest";

// A loop that never yields, so the page's timers, Vitest's test limit among them, never fire.
const spinForever = (): number => {
  let turns = 0;
  while (performance.now() >= 0)
    turns++;
  return turns;
};

it("spins without yielding", () => {
  spinForever();
});
