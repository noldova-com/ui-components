/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ChromiumTrace } from "../../scripts/angular/chromium-trace.ts";
import type { IBrowserTracer } from "../../scripts/angular/interfaces/i-browser-tracer.ts";
import type { IChromiumBrowser } from "../../scripts/angular/interfaces/i-chromium-browser.ts";
import type { ITraceDataEvent } from "../../scripts/angular/interfaces/i-trace-data-event.ts";
import type { ITraceEvent } from "../../scripts/angular/interfaces/i-trace-event.ts";

// A browser whose trace holds the given events, in parts of two, or whose trace never ends.
class FakeBrowser implements IChromiumBrowser, IBrowserTracer {
  public readonly sent: string[] = [];
  private readonly events: readonly ITraceEvent[] | null;
  private collect: (event: ITraceDataEvent) => void = () => undefined;
  private complete: () => void = () => undefined;

  public constructor(events: readonly ITraceEvent[] | null) {
    this.events = events;
  }

  public async newBrowserCDPSession(): Promise<IBrowserTracer> {
    this.sent.push("session");
    return this;
  }

  public async send(method: string): Promise<unknown> {
    this.sent.push(method);
    const events = this.events;
    if (method === "Tracing.end" && !Object.isNull(events))
      setImmediate(() => {
        for (let at = 0; at < events.length; at += 2)
          this.collect({ value: events.slice(at, at + 2) });
        this.complete();
      });
    return {};
  }

  public on(_event: "Tracing.dataCollected", listener: (event: ITraceDataEvent) => void): unknown {
    this.collect = listener;
    return this;
  }

  public async detach(): Promise<void> {
    this.sent.push("detach");
  }

  public once(_event: "Tracing.tracingComplete", listener: () => void): unknown {
    this.complete = listener;
    return this;
  }
}

class TraceEvents {
  public static named(kind: "process_name" | "thread_name", pid: number, tid: number, name: string): ITraceEvent {
    return { name: kind, ph: "M", pid, tid, ts: 0, args: { name } };
  }

  public static of(ph: string, pid: number, tid: number, seconds: number, name: string, values: Partial<ITraceEvent> = {}): ITraceEvent {
    return { name, ph, pid, tid, ts: seconds * 1_000_000, ...values };
  }
}

describe("ChromiumTrace", () => {
  it("starts once, then gives each thread's work that began over the limit ago and didn't end, outermost first, with its process's name, and starts again after", async () => {
    const browser = new FakeBrowser([
      TraceEvents.named("process_name", 30, 30, "Renderer"),
      TraceEvents.named("thread_name", 30, 30, "CrRendererMain"),
      TraceEvents.named("thread_name", 30, 31, "Compositor"),
      TraceEvents.named("process_name", 20, 20, "Renderer"),
      TraceEvents.named("thread_name", 20, 20, "CrRendererMain"),
      TraceEvents.named("process_name", 10, 10, "Browser"),
      TraceEvents.named("thread_name", 10, 10, "CrBrowserMain"),
      TraceEvents.of("B", 30, 30, 92, "Wait", { args: { file: "wait.cc" } }),
      TraceEvents.of("E", 30, 30, 90, "dropped"),
      TraceEvents.of("B", 30, 30, 91, "Frame"),
      TraceEvents.of("B", 30, 30, 93, "Ended"),
      TraceEvents.of("E", 30, 30, 94, "Ended"),
      TraceEvents.of("B", 30, 31, 95, "Draw", { args: {} }),
      TraceEvents.of("B", 20, 20, 99.5, "Trace's own end"),
      TraceEvents.of("X", 10, 10, 99, "Task", { dur: 1_000_000 })
    ]);
    const trace = new ChromiumTrace(5_000, 1_000);
    await Promise.all([trace.startAsync(browser), trace.startAsync(browser)]);

    const [lines, same] = await Promise.all([trace.describeAsync(new Map([[30, ", session first"]])), trace.describeAsync(new Map())]);
    const ended = [...browser.sent];
    await trace.startAsync(browser);

    assert.deepEqual([ended, browser.sent.slice(ended.length), lines === same, lines], [["session", "Tracing.start", "Tracing.end", "detach"], ["session", "Tracing.start"], true, [
      "Chromium's trace, with the work each thread had open for over 1000 ms when it was read, outermost first, from the last 10 s the buffer held:",
      "  Renderer 20:",
      "    main thread: no such work",
      "  Renderer 30, session first:",
      "    main thread:",
      "      Frame, for 9000 ms",
      "      Wait, for 8000 ms, {\"file\":\"wait.cc\"}",
      "    thread Compositor:",
      "      Draw, for 5000 ms"
    ]]);
  });

  it("says why it gives nothing: it never started, the browser refused it, or it didn't end within its limit", async () => {
    const refused = new ChromiumTrace();
    await refused.startAsync({ newBrowserCDPSession: async () => await Promise.reject(new Error("Tracing has already been started")) });
    const late = new ChromiumTrace(50);
    await late.startAsync(new FakeBrowser(null));

    assert.deepEqual([...await new ChromiumTrace().describeAsync(new Map()), ...await refused.describeAsync(new Map()), ...await late.describeAsync(new Map())], [
      "Chromium's trace: not read, as it didn't start",
      "Chromium's trace: not read, Error: Tracing has already been started",
      "Chromium's trace: not read within 50 ms"
    ]);
  });
});
