/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ITraceEvent } from "./i-trace-event.ts";

// The Chrome DevTools Protocol's Tracing.dataCollected event: a part of the trace.
export interface ITraceDataEvent {
  readonly value: readonly ITraceEvent[];
}
