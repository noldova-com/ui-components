/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IVitestTestCase } from "./i-vitest-test-case.ts";

// The part of a Vitest test file's children the stuck test reporter reads: its tests still pending.
export interface IVitestTestChildren {
  allTests(state: "pending"): Iterable<IVitestTestCase>;
}
