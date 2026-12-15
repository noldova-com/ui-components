/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { ITraceEvent } from "./interfaces/i-trace-event.ts";

// One thread's events in a Chromium trace: the work it began and didn't end is what it was doing when the trace ended.
export class TracedThread {
  private static readonly ARGUMENTS_LIMIT: number = 300;
  private static readonly BEGIN: string = "B";
  private static readonly END: string = "E";

  public readonly process: number;
  public name: string = "";
  private readonly events: ITraceEvent[] = [];

  public constructor(process: number) {
    this.process = process;
  }

  // Work that ended, which Chromium gives as one event with its duration, doesn't count, so only what began or ended alone is kept.
  public add(event: ITraceEvent): void {
    if (event.ph === TracedThread.BEGIN || event.ph === TracedThread.END)
      this.events.push(event);
  }

  // The work open at the given time for longer than the given milliseconds, outermost first. The buffer drops its oldest events, so an end whose
  // beginning it dropped ends nothing.
  public openAt(time: number, longerThan: number): readonly string[] {
    const open: ITraceEvent[] = [];
    for (const event of this.events.sort((a, b) => a.ts - b.ts)) {
      if (event.ph === TracedThread.BEGIN)
        open.push(event);
      else
        open.pop();
    }
    return open.filter(t => time - t.ts > longerThan * 1_000).map(t => `${t.name}, for ${Math.round((time - t.ts) / 1_000)} ms${TracedThread.argumentsOf(t)}`);
  }

  private static argumentsOf(event: ITraceEvent): string {
    const text = JSON.stringify(event.args ?? {});
    return text === "{}" ? "" : `, ${text.slice(0, TracedThread.ARGUMENTS_LIMIT)}`;
  }
}
