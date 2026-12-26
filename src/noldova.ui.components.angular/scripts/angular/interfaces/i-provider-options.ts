/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ILaunchOptions } from "./i-launch-options.ts";

// The part of the Playwright provider's options the Chromium switches plugin sets.
export interface IProviderOptions {
  readonly launchOptions?: ILaunchOptions;
}
