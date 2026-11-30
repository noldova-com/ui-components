/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IVitestTestModule } from "./i-vitest-test-module.ts";
import type { IVitestTestOptions } from "./i-vitest-test-options.ts";

// The part of a Vitest test the stuck test reporter reads.
export interface IVitestTestCase {
  readonly type: "test";
  readonly fullName: string;
  readonly options: IVitestTestOptions;
  readonly module: IVitestTestModule;
}
