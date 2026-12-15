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
import { TraceEvents, TracingBrowser } from "./fixtures/tracing-browser.fixture.ts";

describe("ChromiumTrace", () => {
  it("starts once, then gives each thread's work that began over the limit ago and didn't end, outermost first, with its process's name, and starts again at once", async () => {
    const browser = new TracingBrowser([[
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
    ]]);
    const trace = new ChromiumTrace(5_000, 1_000);
    await Promise.all([trace.startAsync(browser), trace.startAsync(browser)]);

    const [lines, same] = await Promise.all([trace.describeAsync(new Map([[30, ", session first"]])), trace.describeAsync(new Map())]);
    await new Promise(resolve => setImmediate(resolve));

    assert.deepEqual([browser.sent, lines === same, lines], [["session", "Tracing.start", "Tracing.end", "detach", "session", "Tracing.start"], true, [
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
    await late.startAsync(new TracingBrowser([null]));

    assert.deepEqual([...await new ChromiumTrace().describeAsync(new Map()), ...await refused.describeAsync(new Map()), ...await late.describeAsync(new Map())], [
      "Chromium's trace: not read, as it didn't start",
      "Chromium's trace: not read, Error: Tracing has already been started",
      "Chromium's trace: not read within 50 ms"
    ]);
  });

  it("lets commands go on past its limit when the start never answers, then lets go of that session and reads the next one's trace", async () => {
    const browser = new TracingBrowser([null, TraceEvents.stalled("Frame", 3)], async t => t === "Tracing.start" ? await new Promise<never>(() => undefined) : {});
    const trace = new ChromiumTrace(50, 1_000, 50);
    await trace.startAsync(browser);
    await trace.startAsync(browser);

    const late = await trace.describeAsync(new Map());
    const read = await trace.describeAsync(new Map());

    assert.deepEqual([browser.sent.slice(0, 5), late, read.slice(1)], [["session", "Tracing.start", "detach", "session", "Tracing.start"], ["Chromium's trace: not read within 50 ms"],
      ["  Renderer 30:", "    main thread:", "      Frame, for 3000 ms"]]);
  });

  it("reads the next trace after one that didn't end within its limit, without the first one's events when they come at last", async () => {
    const browser = new TracingBrowser([null, TraceEvents.stalled("Second", 3)]);
    const trace = new ChromiumTrace(50);
    await trace.startAsync(browser);

    const late = await trace.describeAsync(new Map());
    browser.sessions[0]?.finish(TraceEvents.stalled("First", 9));
    const read = await trace.describeAsync(new Map());

    assert.deepEqual([browser.sent.slice(0, 6), late, read.slice(1)], [["session", "Tracing.start", "Tracing.end", "detach", "session", "Tracing.start"],
      ["Chromium's trace: not read within 50 ms"], ["  Renderer 30:", "    main thread:", "      Second, for 3000 ms"]]);
  });

  for (const stalled of ["session", "detach"])
    it(`reads the next trace though the first one's ${stalled} doesn't answer, and closes a session that opens late without starting its trace`, async () => {
      let answer: () => void = () => undefined;
      const answered = new Promise<void>(resolve => {
        answer = resolve;
      });
      const browser = new TracingBrowser([null, TraceEvents.stalled("Frame", 3)], async t => t === stalled ? await answered : {});
      const trace = new ChromiumTrace(200, 1_000, 50);
      await trace.startAsync(browser);

      const late = await trace.describeAsync(new Map());
      const read = await trace.describeAsync(new Map());
      await new Promise(resolve => setImmediate(resolve));
      const before = browser.sent.filter(t => t === "Tracing.start" || t === "detach");
      answer();
      await new Promise(resolve => setImmediate(resolve));
      const after = browser.sent.filter(t => t === "Tracing.start" || t === "detach");

      const isOpening = stalled === "session";
      assert.deepEqual([late, read.slice(1), before.length, after.slice(before.length)], [["Chromium's trace: not read within 200 ms"],
        ["  Renderer 30:", "    main thread:", "      Frame, for 3000 ms"], isOpening ? 3 : 5, isOpening ? ["detach"] : []]);
    });

  it("names why a trace couldn't end, lets go of its session and reads the next one's trace", async () => {
    const browser = new TracingBrowser([null, TraceEvents.stalled("Frame", 3)], async t => t === "Tracing.end" ? await Promise.reject(new Error("Tracing is not started")) : {});
    const trace = new ChromiumTrace();
    await trace.startAsync(browser);

    const failed = await trace.describeAsync(new Map());
    const read = await trace.describeAsync(new Map());

    assert.deepEqual([browser.sent.slice(0, 6), failed, read.slice(1)], [["session", "Tracing.start", "Tracing.end", "detach", "session", "Tracing.start"],
      ["Chromium's trace: not read, Error: Tracing is not started"], ["  Renderer 30:", "    main thread:", "      Frame, for 3000 ms"]]);
  });
});
