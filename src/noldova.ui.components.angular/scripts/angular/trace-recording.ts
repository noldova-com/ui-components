/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { IBrowserTracer } from "./interfaces/i-browser-tracer.ts";
import type { IChromiumBrowser } from "./interfaces/i-chromium-browser.ts";
import type { ITraceDataEvent } from "./interfaces/i-trace-data-event.ts";
import type { ITraceEvent } from "./interfaces/i-trace-event.ts";
import { TracedThread } from "./traced-thread.ts";

// One recording of Chromium's trace, in a browser session of its own, with the events it gave. A later recording has its own session and events, so
// one that answers late changes nothing but itself.
export class TraceRecording {
  private static readonly CATEGORIES: readonly string[] = ["toplevel", "cc", "blink", "viz", "base"];
  private static readonly BUFFER: number = 100_000;
  private static readonly RELEASED: string = "the recording was given up before it started";

  // Ends once the browser records, or fails with why it doesn't.
  public readonly started: Promise<void>;
  public readonly threads: Map<string, TracedThread> = new Map();
  public readonly processes: Map<number, string> = new Map();
  private readonly session: Promise<IBrowserTracer>;
  private first: number = Number.POSITIVE_INFINITY;
  private last: number = 0;
  private isReleased: boolean = false;

  // Starts recording once the one before it, if any, let go of the browser, which records one trace at a time.
  public constructor(browser: IChromiumBrowser, released: Promise<void> = Promise.resolve()) {
    this.session = this.openAsync(browser, released);
    this.started = this.startAsync();
    // A start nobody waits for may fail: whoever reads the recording gets the error from the same promise.
    this.started.catch(() => undefined);
  }

  // When the last event ended, in the trace's microseconds.
  public get end(): number {
    return this.last;
  }

  // The time from the first event the buffer held to the last, in microseconds.
  public get length(): number {
    return Math.max(this.last - this.first, 0);
  }

  // Ends the recording and takes in its events.
  public async endAsync(): Promise<void> {
    await this.started;
    const tracer = await this.session;
    tracer.on("Tracing.dataCollected", t => this.collect(t));
    const complete = new Promise<void>(resolve => tracer.once("Tracing.tracingComplete", resolve));
    await tracer.send("Tracing.end");
    await complete;
  }

  // Gives the recording up and closes its session, which ends a recording still running. A session that opens only later is closed without recording;
  // a closed browser has closed it.
  public async releaseAsync(): Promise<void> {
    this.isReleased = true;
    try {
      const tracer = await this.session;
      await tracer.detach();
    }
    catch {
      // The browser gave no session or closed it, so there is nothing to let go of.
    }
  }

  private async openAsync(browser: IChromiumBrowser, released: Promise<void>): Promise<IBrowserTracer> {
    await released;
    this.throwOnceReleased();
    return await browser.newBrowserCDPSession();
  }

  private throwOnceReleased(): void {
    if (this.isReleased)
      throw new Error(TraceRecording.RELEASED);
  }

  private async startAsync(): Promise<void> {
    const tracer = await this.session;
    this.throwOnceReleased();
    await tracer.send("Tracing.start", {
      transferMode: "ReportEvents",
      traceConfig: { recordMode: "recordContinuously", traceBufferSizeInKb: TraceRecording.BUFFER, includedCategories: TraceRecording.CATEGORIES }
    });
  }

  private collect(data: ITraceDataEvent): void {
    for (const event of data.value) {
      if (!this.keep(event))
        continue;
      this.first = Math.min(this.first, event.ts);
      this.last = Math.max(this.last, event.ts + (event.dur ?? 0));
    }
  }

  // Keeps the event under its thread, or the name it gives, and returns whether it has a time.
  private keep(event: ITraceEvent): boolean {
    const key = `${event.pid}:${event.tid}`;
    const thread = this.threads.get(key) ?? new TracedThread(event.pid);
    this.threads.set(key, thread);
    if (event.ph !== "M") {
      thread.add(event);
      return true;
    }
    if (event.name === "thread_name")
      thread.name = String(event.args?.name);
    if (event.name === "process_name")
      this.processes.set(event.pid, String(event.args?.name));
    return false;
  }
}
