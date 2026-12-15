/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ITraceEventArguments } from "./i-trace-event-arguments.ts";

// The part of a Chromium trace event the trace reader uses. Its phase is "B" for work that began, "E" for its end, "X" for work that ended, with its
// duration, and "M" for a process's or thread's name; its time is in microseconds.
export interface ITraceEvent {
  readonly name: string;
  readonly ph: string;
  readonly pid: number;
  readonly tid: number;
  readonly ts: number;
  readonly dur?: number | undefined;
  readonly args?: ITraceEventArguments | undefined;
}
