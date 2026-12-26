/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IProviderOptions } from "./i-provider-options.ts";

// The browser provider a Vitest configuration names, as the Playwright provider's own function makes it.
export interface IConfiguredProvider {
  readonly options: IProviderOptions;
}
