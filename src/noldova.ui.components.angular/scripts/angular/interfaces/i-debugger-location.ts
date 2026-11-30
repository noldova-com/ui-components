/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// The part of a Chrome DevTools Protocol location the page stack reads: its script, and its line and column counted from 0.
export interface IDebuggerLocation {
  readonly scriptId: string;
  readonly lineNumber: number;
  readonly columnNumber?: number | undefined;
}
