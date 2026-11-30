/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IDebuggerCallFrame } from "./i-debugger-call-frame.ts";

// The part of the Chrome DevTools Protocol's Debugger.paused event the page stack reads.
export interface IDebuggerPausedEvent {
  readonly callFrames: readonly IDebuggerCallFrame[];
}
