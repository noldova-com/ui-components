/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IChromiumBrowser } from "./i-chromium-browser.ts";
import type { IPageDebugger } from "./i-page-debugger.ts";

// The part of Vitest's browser provider the stuck test reporter uses: a Chrome DevTools Protocol session on a browser session's page, and
// the browser itself, null until it runs.
export interface IVitestBrowserProvider {
  readonly browser?: IChromiumBrowser | null | undefined;
  readonly getCDPSession?: ((sessionId: string) => Promise<IPageDebugger>) | undefined;
}
