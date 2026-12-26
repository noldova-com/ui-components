/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IVitestBrowserProvider } from "../../../scripts/angular/interfaces/i-vitest-browser-provider.ts";

// The part of a browser command's context the command line's reader uses.
export interface IProviderCommandContext {
  readonly provider: IVitestBrowserProvider;
}
