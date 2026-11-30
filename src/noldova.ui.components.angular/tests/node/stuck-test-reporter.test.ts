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
import { fileURLToPath } from "node:url";

import { BrowserCommandLog } from "../../scripts/angular/browser-command-log.ts";
import type { IDebuggerPausedEvent } from "../../scripts/angular/interfaces/i-debugger-paused-event.ts";
import type { IPageDebugger } from "../../scripts/angular/interfaces/i-page-debugger.ts";
import { PageStack } from "../../scripts/angular/page-stack.ts";
import { StuckTestLimits } from "../../scripts/angular/stuck-test-limits.ts";
import type { ProcessResult } from "../../scripts/process-result.ts";
import { ProcessRunner } from "../../scripts/processes/process-runner.ts";

const vitest = fileURLToPath(new URL("../../../../node_modules/vitest/vitest.mjs", import.meta.url));
const fixture = fileURLToPath(new URL("../fixtures/stuck-test/", import.meta.url));
// Far past the fixture's limits, so a reporter that never fires fails the test rather than hang it.
const runLimit = 120_000;

const runFixtureAsync = async (name: string): Promise<ProcessResult> => await new ProcessRunner().captureAsync(process.execPath,
  [vitest, "run", "--config", "vitest.config.mts"], fixture, runLimit, { ...process.env, NOLDOVA_STUCK_FIXTURE: name });
const linesOf = (run: ProcessResult): readonly string[] => run.text.split(/\r?\n/u);

// A page's Chrome DevTools Protocol session as the debugger's own replies make it: one that answers the pause, then sends the stack or nothing, or one
// that never answers it.
class FakePageDebugger implements IPageDebugger {
  public readonly sent: string[] = [];
  private readonly answersPause: boolean;
  private readonly paused: IDebuggerPausedEvent | null;
  private listener: ((event: IDebuggerPausedEvent) => void) | null = null;

  public constructor(answersPause: boolean, paused: IDebuggerPausedEvent | null) {
    this.answersPause = answersPause;
    this.paused = paused;
  }

  public async send(method: string, params?: object): Promise<unknown> {
    this.sent.push(Object.isUndefined(params) ? method : `${method} ${JSON.stringify(params)}`);
    if (method !== "Debugger.pause")
      return {};
    if (!this.answersPause)
      return await new Promise<never>(() => undefined);
    const paused = this.paused;
    const listener = this.listener;
    if (!Object.isNull(paused) && !Object.isNull(listener))
      setImmediate(() => listener(paused));
    return {};
  }

  public once(_event: "Debugger.paused", listener: (event: IDebuggerPausedEvent) => void): unknown {
    this.listener = listener;
    return this;
  }

  public async detach(): Promise<void> {
    this.sent.push("detach");
  }
}

describe("BrowserCommandLog", () => {
  it("names each session's running commands, oldest first, with what sent them and for how long, and forgets each that ended", () => {
    const log = new BrowserCommandLog();
    log.start("__vitest_click", "first", "/repository/tests/a.spec.ts", 2_000);
    log.start("__vitest_viewport", "first", undefined, 1_000);
    const end = log.start("__vitest_viewport", "second", "/repository/tests/b.spec.ts", 1_500);
    end();

    assert.deepEqual([log.sessions(), log.describe("first", 3_500, t => t.replace("/repository/", "")), log.describe("second", 3_500, t => t)], [
      ["first"],
      ["\"__vitest_viewport\" from the session's orchestrator, running for 2500 ms", "\"__vitest_click\" from tests/a.spec.ts, running for 1500 ms"],
      []
    ]);
  });
});

describe("StuckTestLimits", () => {
  it("takes each limit a reporter's options give as a number, and the default for each they leave out or give otherwise", () => {
    const given = StuckTestLimits.fromOptions({ check: 250, load: "3000", pause: 2_000 });
    const defaults = [StuckTestLimits.fromOptions({}), StuckTestLimits.fromOptions(null), StuckTestLimits.fromOptions(undefined)];

    assert.deepEqual([[given.check, given.margin, given.load, given.pause], defaults.map(t => [t.check, t.margin, t.load, t.pause])],
      [[250, 30_000, 100_000, 2_000], [[5_000, 30_000, 100_000, 5_000], [5_000, 30_000, 100_000, 5_000], [5_000, 30_000, 100_000, 5_000]]]);
  });
});

describe("PageStack", () => {
  it("turns a page's debugger on with its breakpoints off, then gives the stack its pause stops and resumes it, without a detach", async () => {
    const page = new FakePageDebugger(true, { callFrames: [
      { functionName: "spinForever", url: "http://localhost/busy.js", location: { lineNumber: 2, columnNumber: 4 } },
      { functionName: "", url: "http://localhost/busy.js", location: { lineNumber: 9 } }
    ] });
    const stack = new PageStack(5_000);
    await stack.armAsync("session", async () => page);

    assert.deepEqual([stack.sessions(), await stack.readAsync("session"), page.sent], [
      ["session"],
      ["busy, its JavaScript stack:", "  at spinForever (http://localhost/busy.js:3:5)", "  at <anonymous> (http://localhost/busy.js:10:1)"],
      ["Debugger.enable", "Debugger.setBreakpointsActive {\"active\":false}", "Debugger.pause", "Debugger.resume"]
    ]);
  });

  it("calls a page idle when no JavaScript runs within the wait, and detaches it, which drops the pause still pending", async () => {
    const page = new FakePageDebugger(true, null);
    const stack = new PageStack(200);
    await stack.armAsync("session", async () => page);

    assert.deepEqual([await stack.readAsync("session"), page.sent.slice(2)], [
      ["idle: no JavaScript ran within 200 ms of the debugger's pause, so it waits on something outside it"],
      ["Debugger.pause", "detach"]
    ]);
  });

  it("calls a page silent when it doesn't answer the pause within the wait", async () => {
    const page = new FakePageDebugger(false, null);
    const stack = new PageStack(200);
    await stack.armAsync("session", async () => page);

    assert.deepEqual(await stack.readAsync("session"), ["silent: it didn't answer the debugger's pause within 200 ms"]);
  });

  it("names a page whose debugger never came on, and tries again at the next arm", async () => {
    const stack = new PageStack(200);
    await stack.armAsync("session", async () => await new Promise<never>(() => undefined));
    const before = await stack.readAsync("session");
    const page = new FakePageDebugger(true, null);
    await stack.armAsync("session", async () => page);

    assert.deepEqual([before, page.sent], [["unread: it stopped answering before its debugger was on"], ["Debugger.enable", "Debugger.setBreakpointsActive {\"active\":false}"]]);
  });
});

describe("StuckTestReporter", () => {
  it("names a test whose page never yields, with its page's stack, and stops the run with exit code 1", async () => {
    const run = await runFixtureAsync("busy");
    const lines = linesOf(run);

    assert.deepEqual([run.exitCode, lines.includes("  busy.fixture.ts > spins without yielding"), lines.some(t => t.startsWith("  page: busy")),
      lines.some(t => /^ +at spinForever \(.+busy\.fixture\.ts:\d+:\d+\)$/u.test(t))], [1, true, true, true], run.text);
  });

  it("names a file whose import never settles, alone, once its load limit passes, and stops the run with exit code 1", async () => {
    const run = await runFixtureAsync("loading");
    const lines = linesOf(run);

    assert.deepEqual([run.exitCode, lines.includes("  loading.fixture.ts"), lines.some(t => t.startsWith("  loading.fixture.ts > "))], [1, true, false], run.text);
  });

  it("leaves a page whose debugger it turned on running past a debugger statement", async () => {
    const run = await runFixtureAsync("debugger");

    assert.equal(run.exitCode, 0, run.text);
  });
});
