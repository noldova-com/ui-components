/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IConfiguredInstance } from "./i-configured-instance.ts";
import type { IConfiguredProvider } from "./i-configured-provider.ts";

// The part of a Vitest configuration's browser option the Chromium switches plugin reads.
export interface IConfiguredBrowser {
  provider?: IConfiguredProvider | undefined;
  readonly instances?: readonly IConfiguredInstance[] | undefined;
}
