/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IPageDebugger } from "./i-page-debugger.ts";

// The part of Vitest's browser provider the stuck test reporter uses: a Chrome DevTools Protocol session on a browser session's page.
export interface IVitestBrowserProvider {
  readonly getCDPSession?: ((sessionId: string) => Promise<IPageDebugger>) | undefined;
}
