/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IVitestConfig } from "./i-vitest-config.ts";

// The part of a Vitest project's configuration the stuck test reporter reads: its root and its test and hook limits.
export interface IVitestProjectConfig extends IVitestConfig {
  readonly testTimeout: number;
  readonly hookTimeout: number;
}
