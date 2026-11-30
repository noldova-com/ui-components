/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IDebuggerPausedEvent } from "./i-debugger-paused-event.ts";
import type { IDebuggerScriptParsedEvent } from "./i-debugger-script-parsed-event.ts";

// The part of a Chrome DevTools Protocol session the page stack uses.
export interface IPageDebugger {
  send(method: string, params?: object): Promise<unknown>;
  on(event: "Debugger.scriptParsed", listener: (event: IDebuggerScriptParsedEvent) => void): unknown;
  once(event: "Debugger.paused", listener: (event: IDebuggerPausedEvent) => void): unknown;
  detach(): Promise<void>;
}
