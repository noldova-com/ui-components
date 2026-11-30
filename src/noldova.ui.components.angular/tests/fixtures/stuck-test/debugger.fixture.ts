/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { beforeAll, expect, it } from "vitest";
import { page } from "vitest/browser";

// The reporter turns a page's debugger on before the page's first browser command runs, as a long run's pages send commands long before one stops.
beforeAll(async () => {
  await page.viewport(414, 896);
});

// The reporter turns the page's breakpoints and debugger statements off with its debugger, so this one doesn't stop the page.
it("runs past a debugger statement", () => {
  debugger;
  expect(1 + 1).toBe(2);
});
