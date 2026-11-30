/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IVitestBrowserProvider } from "./i-vitest-browser-provider.ts";

// The part of a browser command's context the stuck test reporter reads: the session that sent it, its test file, if any, and the provider.
export interface IVitestCommandContext {
  readonly sessionId: string;
  readonly testPath: string | undefined;
  readonly provider: IVitestBrowserProvider;
}
