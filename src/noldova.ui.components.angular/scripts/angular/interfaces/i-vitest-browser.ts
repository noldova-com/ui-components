/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IVitestBrowserProvider } from "./i-vitest-browser-provider.ts";
import type { IVitestCommandContext } from "./i-vitest-command-context.ts";

// The part of a Vitest project's browser the stuck test reporter uses: what runs each command a page sends, and its provider, which is undefined
// until the browser instance runs and after it closes.
export interface IVitestBrowser {
  readonly provider: IVitestBrowserProvider | undefined;

  triggerCommand: (name: string, context: IVitestCommandContext, ...payload: unknown[]) => unknown;
}
