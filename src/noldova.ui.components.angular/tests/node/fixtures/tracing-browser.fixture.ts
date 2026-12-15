/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { IBrowserTracer } from "../../../scripts/angular/interfaces/i-browser-tracer.ts";
import type { IChromiumBrowser } from "../../../scripts/angular/interfaces/i-chromium-browser.ts";
import type { ITraceDataEvent } from "../../../scripts/angular/interfaces/i-trace-data-event.ts";
import type { ITraceEvent } from "../../../scripts/angular/interfaces/i-trace-event.ts";

// One session of a tracing browser: it answers each method as the given function does, then gives its events in parts of two, or never ends.
export class TracingSession implements IBrowserTracer {
  private readonly sent: string[];
  private readonly events: readonly ITraceEvent[] | null;
  private readonly answerAsync: (method: string) => Promise<unknown>;
  private collect: (event: ITraceDataEvent) => void = () => undefined;
  private complete: () => void = () => undefined;

  public constructor(sent: string[], events: readonly ITraceEvent[] | null, answerAsync: (method: string) => Promise<unknown>) {
    this.sent = sent;
    this.events = events;
    this.answerAsync = answerAsync;
  }

  public async send(method: string): Promise<unknown> {
    this.sent.push(method);
    const answer = await this.answerAsync(method);
    const events = this.events;
    if (method === "Tracing.end" && !Object.isNull(events))
      setImmediate(() => this.finish(events));
    return answer;
  }

  // Gives the events and ends the trace, as a browser does once it is asked to, however late.
  public finish(events: readonly ITraceEvent[]): void {
    for (let at = 0; at < events.length; at += 2)
      this.collect({ value: events.slice(at, at + 2) });
    this.complete();
  }

  public on(_event: "Tracing.dataCollected", listener: (event: ITraceDataEvent) => void): unknown {
    this.collect = listener;
    return this;
  }

  public once(_event: "Tracing.tracingComplete", listener: () => void): unknown {
    this.complete = listener;
    return this;
  }

  public async detach(): Promise<void> {
    this.sent.push("detach");
    await this.answerAsync("detach");
  }
}

// A browser whose sessions' traces hold the given events in turn, or never end where the events are null, as they do past the last; the function
// answers the first session's opening, as "session", its methods and its detach, and the others answer at once.
export class TracingBrowser implements IChromiumBrowser {
  public readonly sent: string[] = [];
  public readonly sessions: TracingSession[] = [];
  private readonly traces: readonly (readonly ITraceEvent[] | null)[];
  private readonly answerAsync: (method: string) => Promise<unknown>;

  public constructor(traces: readonly (readonly ITraceEvent[] | null)[], answerAsync: (method: string) => Promise<unknown> = async () => ({})) {
    this.traces = traces;
    this.answerAsync = answerAsync;
  }

  public async newBrowserCDPSession(): Promise<IBrowserTracer> {
    this.sent.push("session");
    const answerAsync = this.sessions.length === 0 ? this.answerAsync : async (): Promise<unknown> => ({});
    const session = new TracingSession(this.sent, this.traces[this.sessions.length] ?? null, answerAsync);
    this.sessions.push(session);
    await answerAsync("session");
    return session;
  }

  public count(method: string): number {
    return this.sent.filter(t => t === method).length;
  }
}

// Events as Chromium's trace gives them.
export class TraceEvents {
  public static named(kind: "process_name" | "thread_name", pid: number, tid: number, name: string): ITraceEvent {
    return { name: kind, ph: "M", pid, tid, ts: 0, args: { name } };
  }

  public static of(ph: string, pid: number, tid: number, seconds: number, name: string, values: Partial<ITraceEvent> = {}): ITraceEvent {
    return { name, ph, pid, tid, ts: seconds * 1_000_000, ...values };
  }

  // A trace of one renderer whose main thread began the named work and is still in it after the given seconds.
  public static stalled(name: string, seconds: number): readonly ITraceEvent[] {
    return [
      TraceEvents.named("process_name", 30, 30, "Renderer"),
      TraceEvents.named("thread_name", 30, 30, "CrRendererMain"),
      TraceEvents.of("B", 30, 30, 10, name),
      TraceEvents.of("X", 30, 31, 10 + seconds, "Task")
    ];
  }
}
