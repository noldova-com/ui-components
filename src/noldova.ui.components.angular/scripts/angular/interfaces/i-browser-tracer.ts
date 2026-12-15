/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ITraceDataEvent } from "./i-trace-data-event.ts";

// The part of a whole browser's Chrome DevTools Protocol session the trace reader uses.
export interface IBrowserTracer {
  send(method: string, params?: object): Promise<unknown>;
  on(event: "Tracing.dataCollected", listener: (event: ITraceDataEvent) => void): unknown;
  once(event: "Tracing.tracingComplete", listener: () => void): unknown;
  detach(): Promise<void>;
}
