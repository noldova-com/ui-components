/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IConfiguredTest } from "./i-configured-test.ts";

// The part of a Vite configuration the Chromium switches plugin reads.
export interface ITestConfiguration {
  readonly test?: IConfiguredTest | undefined;
}
