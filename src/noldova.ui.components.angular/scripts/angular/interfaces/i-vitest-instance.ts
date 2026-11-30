/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IVitestConfig } from "./i-vitest-config.ts";

// The part of Vitest's main object the stuck test reporter uses.
export interface IVitestInstance {
  readonly config: IVitestConfig;

  exit(force: boolean): Promise<void>;
}
