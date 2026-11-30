/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IDebuggerLocation } from "./i-debugger-location.ts";

// The part of a Chrome DevTools Protocol call frame the page stack reads.
export interface IDebuggerCallFrame {
  readonly functionName: string;
  readonly url: string;
  readonly location: IDebuggerLocation;
}
