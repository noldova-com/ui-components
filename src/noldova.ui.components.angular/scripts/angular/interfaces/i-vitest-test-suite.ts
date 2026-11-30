/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IVitestTestModule } from "./i-vitest-test-module.ts";

// The part of a Vitest suite the stuck test reporter reads: the file it is in.
export interface IVitestTestSuite {
  readonly type: "suite";
  readonly module: IVitestTestModule;
}
