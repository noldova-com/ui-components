/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IBrowserTracer } from "./i-browser-tracer.ts";

// The part of Playwright's browser the stuck test reporter uses: a Chrome DevTools Protocol session on the whole browser, which Chromium alone has.
export interface IChromiumBrowser {
  newBrowserCDPSession(): Promise<IBrowserTracer>;
}
