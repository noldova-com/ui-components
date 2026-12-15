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
import type { ITraceEvent } from "./interfaces/i-trace-event.ts";
import { TracedThread } from "./traced-thread.ts";

// What Chromium itself says each of its threads is doing (#51). The test browser carries no function names, so a native stack of it
// gives addresses alone, while Chromium's own trace names the work a thread began and didn't end, such as a frame waiting for the compositor or a
// request that blocks its page, even for a main thread that answers nothing. The work shows only when the trace ran as it began, so the trace runs
// from the browser's first command, into a buffer of a fixed size that keeps the newest events. Reading it ends it, and the next command starts it
// again. A browser records one trace at a time, so a run whose tests record
// their own leaves this one off.
export class ChromiumTrace {
  public static readonly CATEGORIES: readonly string[] = ["toplevel", "cc", "blink", "viz", "base"];

  private static readonly BUFFER: number = 100_000;
  private static readonly OFF: string = "Chromium's trace: not read, as it didn't start";
  private static readonly FAILED: string = "Chromium's trace: not read, ";
  private static readonly LATE: string = "Chromium's trace: not read within %d ms";
  private static readonly HEADER: string = "Chromium's trace, with the work each thread had open for over %d ms when it was read, outermost first, from the last %s s the buffer held:";
  private static readonly NOTHING: string = "    main thread: no such work";
  private static readonly RENDERER: string = "Renderer";
  private static readonly MAIN_THREAD: RegExp = /^Cr\w+Main$/u;

  private readonly wait: number;
  private readonly open: number;
  private starting: Promise<IBrowserTracer | string> | null = null;
  private reading: Promise<readonly string[]> | null = null;

  public constructor(wait: number = 30_000, open: number = 1_000) {
    this.wait = wait;
    this.open = open;
  }

  // Starts the trace, unless it runs or was refused.
  public async startAsync(browser: IChromiumBrowser): Promise<void> {
    this.starting ??= ChromiumTrace.recordAsync(browser);
    await this.starting;
  }

  // Ends the trace and gives each thread's open work, naming each process by the given names; a call while another reads gives that one's lines.
  public async describeAsync(names: ReadonlyMap<number, string>): Promise<readonly string[]> {
    this.reading ??= this.readWithinAsync(names).finally(() => {
      this.reading = null;
    });
    return await this.reading;
  }

  private async readWithinAsync(names: ReadonlyMap<number, string>): Promise<readonly string[]> {
    let timer: NodeJS.Timeout | undefined;
    const late = new Promise<readonly string[]>(resolve => {
      timer = setTimeout(() => resolve([ChromiumTrace.LATE.replace("%d", String(this.wait))]), this.wait);
    });
    try {
      return await Promise.race([this.readAsync(names), late]);
    }
    catch (error) {
      return [`${ChromiumTrace.FAILED}${String(error)}`];
    }
    finally {
      clearTimeout(timer);
    }
  }

  private static async recordAsync(browser: IChromiumBrowser): Promise<IBrowserTracer | string> {
    try {
      const tracer = await browser.newBrowserCDPSession();
      await tracer.send("Tracing.start", {
        transferMode: "ReportEvents",
        traceConfig: { recordMode: "recordContinuously", traceBufferSizeInKb: ChromiumTrace.BUFFER, includedCategories: ChromiumTrace.CATEGORIES }
      });
      return tracer;
    }
    catch (error) {
      return String(error);
    }
  }

  private async readAsync(names: ReadonlyMap<number, string>): Promise<readonly string[]> {
    if (Object.isNull(this.starting))
      return [ChromiumTrace.OFF];
    const tracer = await this.starting;
    if (Object.isString(tracer))
      return [`${ChromiumTrace.FAILED}${tracer}`];
    const threads = new Map<string, TracedThread>();
    const processes = new Map<number, string>();
    let first = Number.POSITIVE_INFINITY;
    let last = 0;
    tracer.on("Tracing.dataCollected", t => {
      for (const event of t.value) {
        if (!ChromiumTrace.collect(event, threads, processes))
          continue;
        first = Math.min(first, event.ts);
        last = Math.max(last, event.ts + (event.dur ?? 0));
      }
    });
    const complete = new Promise<void>(resolve => tracer.once("Tracing.tracingComplete", resolve));
    await tracer.send("Tracing.end");
    await complete;
    await tracer.detach();
    this.starting = null;
    return [ChromiumTrace.HEADER.replace("%d", String(this.open)).replace("%s", String(Math.round(Math.max(last - first, 0) / 1_000_000))), ...this.describe(threads, processes, names, last)];
  }

  // Keeps the event under its thread, or the name it gives, and returns whether it has a time.
  private static collect(event: ITraceEvent, threads: Map<string, TracedThread>, processes: Map<number, string>): boolean {
    const key = `${event.pid}:${event.tid}`;
    const thread = threads.get(key) ?? new TracedThread(event.pid);
    threads.set(key, thread);
    if (event.ph !== "M") {
      thread.add(event);
      return true;
    }
    if (event.name === "thread_name")
      thread.name = String(event.args?.name);
    if (event.name === "process_name")
      processes.set(event.pid, String(event.args?.name));
    return false;
  }

  private describe(threads: ReadonlyMap<string, TracedThread>, processes: ReadonlyMap<number, string>, names: ReadonlyMap<number, string>, last: number): readonly string[] {
    const lines: string[] = [];
    for (const [process, role] of [...processes].sort(([a], [b]) => a - b)) {
      const own: string[] = [];
      for (const thread of [...threads.values()].filter(t => t.process === process)) {
        const open = thread.openAt(last, this.open);
        const isMain = ChromiumTrace.MAIN_THREAD.test(thread.name);
        if (open.length > 0)
          own.push(`    ${isMain ? "main thread" : `thread ${thread.name}`}:`, ...open.map(t => `      ${t}`));
        else if (isMain && role === ChromiumTrace.RENDERER)
          own.push(ChromiumTrace.NOTHING);
      }
      if (own.length > 0)
        lines.push(`  ${role} ${process}${names.get(process) ?? ""}:`, ...own);
    }
    return lines;
  }
}
