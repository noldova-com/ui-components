/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IVitestTestCase } from "./i-vitest-test-case.ts";
import type { IVitestTestModule } from "./i-vitest-test-module.ts";
import type { IVitestTestSuite } from "./i-vitest-test-suite.ts";

// The part of a Vitest hook's context the stuck test reporter reads: the test, suite or file the hook runs for.
export interface IVitestHook {
  readonly entity: IVitestTestCase | IVitestTestSuite | IVitestTestModule;
}
