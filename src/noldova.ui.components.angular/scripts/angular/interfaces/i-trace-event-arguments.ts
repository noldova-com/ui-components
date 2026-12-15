/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// A Chromium trace event's arguments, which a process's or thread's name event gives its name in.
export interface ITraceEventArguments {
  readonly name?: unknown;
  readonly [argument: string]: unknown;
}
