/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IConfiguredBrowser } from "./i-configured-browser.ts";

// The part of a Vitest configuration's test option the Chromium switches plugin reads.
export interface IConfiguredTest {
  readonly browser?: IConfiguredBrowser | undefined;
}
