/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { IChromiumBrowser } from "./interfaces/i-chromium-browser.ts";
import { TimeLimit } from "./time-limit.ts";
import { TraceRecording } from "./trace-recording.ts";

// What Chromium itself says each of its threads is doing (#51). The test browser carries no function names, so a native stack of it
// gives addresses alone, while Chromium's own trace names the work a thread began and didn't end, such as a frame waiting for the compositor or a
// request that blocks its page, even for a main thread that answers nothing. The work shows only when the trace ran as it began, so the trace runs
// from the browser's first command, into a buffer of a fixed size that keeps the newest events. Reading it ends it, and it starts again at once,
// however the read ended, as a file that was only slow can stop later without another command. A browser records one trace at a time, so a run whose
// tests record their own leaves this one off.
export class ChromiumTrace {
  private static readonly OFF: string = "Chromium's trace: not read, as it didn't start";
  private static readonly FAILED: string = "Chromium's trace: not read, ";
  private static readonly LATE: string = "Chromium's trace: not read within %d ms";
  private static readonly HEADER: string = "Chromium's trace, with the work each thread had open for over %d ms when it was read, outermost first, from the last %s s the buffer held:";
  private static readonly NOTHING: string = "    main thread: no such work";
  private static readonly RENDERER: string = "Renderer";
  private static readonly MAIN_THREAD: RegExp = /^Cr\w+Main$/u;

  private readonly wait: number;
  private readonly open: number;
  private readonly start: number;
  private browser: IChromiumBrowser | null = null;
  private recording: TraceRecording | null = null;
  private starting: Promise<void> | null = null;
  private reading: Promise<readonly string[]> | null = null;

  // The limits, in milliseconds: how long a read may take, how long work was open to be named, and how long the first command waits for the start and
  // the next recording for the last one to let go of the browser.
  public constructor(wait: number = 30_000, open: number = 1_000, start: number = 5_000) {
    this.wait = wait;
    this.open = open;
    this.start = start;
  }

  // Starts the trace, once, and ends when it runs, the browser refused it or the limit passes; a browser that answers later still records.
  public async startAsync(browser: IChromiumBrowser): Promise<void> {
    this.starting ??= this.beginAsync(browser);
    await this.starting;
  }

  // Ends the trace, gives each thread's open work, naming each process by the given names, and starts the trace again; a call while another reads
  // gives that one's lines.
  public async describeAsync(names: ReadonlyMap<number, string>): Promise<readonly string[]> {
    this.reading ??= this.readAsync(names).finally(() => {
      this.reading = null;
    });
    return await this.reading;
  }

  private async beginAsync(browser: IChromiumBrowser): Promise<void> {
    this.browser = browser;
    this.recording = new TraceRecording(browser);
    await TimeLimit.withinAsync(this.recording.started.catch(() => undefined), this.start);
  }

  private async readAsync(names: ReadonlyMap<number, string>): Promise<readonly string[]> {
    const browser = this.browser;
    const recording = this.recording;
    if (Object.isNull(browser) || Object.isNull(recording))
      return [ChromiumTrace.OFF];
    try {
      return await TimeLimit.withinAsync(this.linesOfAsync(recording, names), this.wait) ?? [ChromiumTrace.LATE.replace("%d", String(this.wait))];
    }
    catch (error) {
      return [`${ChromiumTrace.FAILED}${String(error)}`];
    }
    finally {
      this.recording = new TraceRecording(browser, this.releaseAsync(recording));
    }
  }

  private async releaseAsync(recording: TraceRecording): Promise<void> {
    await TimeLimit.withinAsync(recording.releaseAsync(), this.start);
  }

  private async linesOfAsync(recording: TraceRecording, names: ReadonlyMap<number, string>): Promise<readonly string[]> {
    await recording.endAsync();
    const lines: string[] = [ChromiumTrace.HEADER.replace("%d", String(this.open)).replace("%s", String(Math.round(recording.length / 1_000_000)))];
    for (const [process, role] of [...recording.processes].sort(([a], [b]) => a - b)) {
      const own: string[] = [];
      for (const thread of [...recording.threads.values()].filter(t => t.process === process)) {
        const open = thread.openAt(recording.end, this.open);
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
