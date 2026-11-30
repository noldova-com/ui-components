/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// The part of the Chrome DevTools Protocol's Debugger.scriptParsed event the page stack reads: each script's id and URL, which a call frame's own
// URL, deprecated, no longer gives.
export interface IDebuggerScriptParsedEvent {
  readonly scriptId: string;
  readonly url: string;
}
