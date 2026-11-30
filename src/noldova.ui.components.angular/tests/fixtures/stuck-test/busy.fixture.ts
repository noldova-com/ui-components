/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { beforeAll, it } from "vitest";
import { page } from "vitest/browser";

// A loop that never yields, so the page's timers, Vitest's test limit among them, never fire.
const spinForever = (): number => {
  let turns = 0;
  while (performance.now() >= 0)
    turns++;
  return turns;
};

// The reporter turns a page's debugger on at the page's first browser command, as a long run's pages send commands long before one stops; the
// debugger answers within milliseconds of the command.
beforeAll(async () => {
  await page.viewport(414, 896);
  await new Promise(resolve => setTimeout(resolve, 500));
});

it("spins without yielding", () => {
  spinForever();
});
