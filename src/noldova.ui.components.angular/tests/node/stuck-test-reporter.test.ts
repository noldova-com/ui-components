/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import { describe, it, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";

import { BrowserCommandLog } from "../../scripts/angular/browser-command-log.ts";
import { ChromiumProcesses } from "../../scripts/angular/chromium-processes.ts";
import type { IDebuggerPausedEvent } from "../../scripts/angular/interfaces/i-debugger-paused-event.ts";
import type { IDebuggerScriptParsedEvent } from "../../scripts/angular/interfaces/i-debugger-script-parsed-event.ts";
import type { IPageDebugger } from "../../scripts/angular/interfaces/i-page-debugger.ts";
import type { IVitestTestProject } from "../../scripts/angular/interfaces/i-vitest-test-project.ts";
import { PageStack } from "../../scripts/angular/page-stack.ts";
import { StuckTestLimits } from "../../scripts/angular/stuck-test-limits.ts";
import StuckTestReporter from "../../scripts/angular/stuck-test-reporter.ts";
import type { ProcessResult } from "../../scripts/process-result.ts";
import { ProcessRunner } from "../../scripts/processes/process-runner.ts";

// Vitest's browser mode run on tests/fixtures/stuck-test/, with the reporter from its plugin and short limits.
class StuckFixture {
  public static readonly ARMED_EARLY: Readonly<Record<string, string>> = { NOLDOVA_STUCK_ARM_EARLY: "1" };

  private static readonly VITEST: string = fileURLToPath(new URL("../../../../node_modules/vitest/vitest.mjs", import.meta.url));
  private static readonly FOLDER: string = fileURLToPath(new URL("../fixtures/stuck-test/", import.meta.url));
  // Far past the fixture's limits, so a reporter that never fires fails the test rather than hang it.
  private static readonly RUN_LIMIT: number = 120_000;

  public static async runAsync(name: string, settings: Readonly<Record<string, string>> = {}): Promise<ProcessResult> {
    return await new ProcessRunner().captureAsync(process.execPath, [StuckFixture.VITEST, "run", "--config", "vitest.config.mts"], StuckFixture.FOLDER,
      StuckFixture.RUN_LIMIT, { ...process.env, ...settings, NOLDOVA_STUCK_FIXTURE: name });
  }

  public static linesOf(run: ProcessResult): readonly string[] {
    return run.text.split(/\r?\n/u);
  }
}

// Chromium's processes as a read that never settles or one that fails makes them, the first noting when it starts.
class StalledProcesses extends ChromiumProcesses {
  public readonly started: Promise<void>;
  private readonly failure: Error | null;
  private start: () => void = () => undefined;

  public constructor(failure: Error | null) {
    super("/proc", "linux");
    this.failure = failure;
    this.started = new Promise<void>(resolve => {
      this.start = resolve;
    });
  }

  public override async describeAsync(): Promise<readonly string[]> {
    this.start();
    if (!Object.isNull(this.failure))
      throw this.failure;
    return await new Promise<never>(() => undefined);
  }
}

// A reporter whose limit on reading Chromium's processes passes once the read has started, or never.
class LimitedReporter extends StuckTestReporter {
  private readonly limit: Promise<void>;

  public constructor(processes: ChromiumProcesses, limit: Promise<void>) {
    super(new StuckTestLimits(50, 1_000, 200, 200), false, processes);
    this.limit = limit;
  }

  protected override async processesLimitAsync(): Promise<void> {
    await this.limit;
  }
}

// The exit code a stopped run set and the lines its reporter wrote after the first.
class StoppedRun {
  public readonly exitCode: typeof process.exitCode;
  public readonly lines: readonly string[];

  public constructor(exitCode: typeof process.exitCode, lines: readonly string[]) {
    this.exitCode = exitCode;
    this.lines = lines;
  }

  // Stops a run of the given reporter on a file that never starts.
  public static async ofAsync(t: TestContext, reporter: StuckTestReporter): Promise<StoppedRun> {
    const project: IVitestTestProject = { config: { root: "/repository", testTimeout: 1_000, hookTimeout: 1_000 } };
    let exited: () => void = () => undefined;
    const exiting = new Promise<void>(resolve => {
      exited = resolve;
    });
    const written: string[] = [];
    t.mock.method(console, "error", (text: string) => {
      written.push(text);
    });
    reporter.onInit({ config: { root: "/repository", reporters: [] }, exit: async () => exited() });
    reporter.onTestRunStart([{ moduleId: "/repository/waiting.spec.ts", project }]);
    await exiting;
    const exitCode = process.exitCode;
    process.exitCode = undefined;
    return new StoppedRun(exitCode, written.join("\n").split("\n").slice(1));
  }
}

// A page's Chrome DevTools Protocol session as the debugger's own replies make it: one that names its script once its debugger is on, then answers
// the pause and sends the stack or nothing, or one that never answers it.
class FakePageDebugger implements IPageDebugger {
  public readonly sent: string[] = [];
  private readonly answersPause: boolean;
  private readonly paused: IDebuggerPausedEvent | null;
  private listener: ((event: IDebuggerPausedEvent) => void) | null = null;
  private parsed: ((event: IDebuggerScriptParsedEvent) => void) | null = null;

  public constructor(answersPause: boolean, paused: IDebuggerPausedEvent | null) {
    this.answersPause = answersPause;
    this.paused = paused;
  }

  public async send(method: string, params?: object): Promise<unknown> {
    this.sent.push(Object.isUndefined(params) ? method : `${method} ${JSON.stringify(params)}`);
    if (method === "Debugger.enable")
      this.parsed?.({ scriptId: "7", url: "http://localhost/busy.js" });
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

  public on(_event: "Debugger.scriptParsed", listener: (event: IDebuggerScriptParsedEvent) => void): unknown {
    this.parsed = listener;
    return this;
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

describe("PageStack", () => {
  it("turns a page's debugger on with its breakpoints off, then gives the stack its pause stops, with each script's URL, and resumes it, without a detach", async () => {
    const page = new FakePageDebugger(true, { callFrames: [
      { functionName: "spinForever", location: { scriptId: "7", lineNumber: 2, columnNumber: 4 } },
      { functionName: "", location: { scriptId: "8", lineNumber: 9 } }
    ] });
    const stack = new PageStack(5_000);
    await stack.armAsync("session", async () => page);

    assert.deepEqual([stack.sessions(), await stack.readAsync("session"), page.sent], [
      ["session"],
      ["busy, its JavaScript stack:", "  at spinForever (http://localhost/busy.js:3:5)", "  at <anonymous> (:10:1)"],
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

  it("ends a session's second arm only once its first one's debugger is on, without opening its session again", async () => {
    const page = new FakePageDebugger(true, null);
    let openPage: (opened: IPageDebugger) => void = () => undefined;
    const opening = new Promise<IPageDebugger>(resolve => {
      openPage = resolve;
    });
    const stack = new PageStack(5_000);
    const first = stack.armAsync("session", async () => await opening);
    let ended = false;
    const second = stack.armAsync("session", async () => await Promise.reject(new Error("opened twice"))).then(() => {
      ended = true;
    });
    await new Promise(resolve => setImmediate(resolve));
    const endedBefore = ended;
    openPage(page);
    await Promise.all([first, second]);

    assert.deepEqual([endedBefore, ended, page.sent], [false, true, ["Debugger.enable", "Debugger.setBreakpointsActive {\"active\":false}"]]);
  });

  it("names a page whose debugger isn't on within the wait, without opening its session again", async () => {
    const stack = new PageStack(200);
    await stack.armAsync("session", async () => await new Promise<never>(() => undefined));
    await stack.armAsync("session", async () => await Promise.reject(new Error("opened twice")));

    assert.deepEqual(await stack.readAsync("session"), ["unread: its debugger wasn't on within 200 ms, as its main thread didn't answer or the browser was slow"]);
  });

  it("reads a page whose debugger turns on after the arm's wait", async () => {
    const page = new FakePageDebugger(true, null);
    let openPage: (opened: IPageDebugger) => void = () => undefined;
    const stack = new PageStack(200);
    await stack.armAsync("session", async () => await new Promise<IPageDebugger>(resolve => {
      openPage = resolve;
    }));
    openPage(page);

    assert.deepEqual(await stack.readAsync("session"), ["idle: no JavaScript ran within 200 ms of the debugger's pause, so it waits on something outside it"]);
  });

  it("names why a page's debugger didn't turn on, and tries again at the next arm", async () => {
    const stack = new PageStack(200);
    await stack.armAsync("session", async () => await Promise.reject(new Error("Page \"session\" was not created")));
    const before = await stack.readAsync("session");
    const page = new FakePageDebugger(true, null);
    await stack.armAsync("session", async () => page);

    assert.deepEqual([before, page.sent], [["unread: its debugger didn't turn on: Page \"session\" was not created"], ["Debugger.enable", "Debugger.setBreakpointsActive {\"active\":false}"]]);
  });

  it("says a page's debugger session threw something that isn't an Error", async () => {
    const stack = new PageStack(200);
    await stack.armAsync("session", async () => await Promise.reject("closed"));

    assert.deepEqual(await stack.readAsync("session"), ["unread: its debugger didn't turn on: a value that isn't an Error was thrown"]);
  });
});

describe("StuckTestReporter", () => {
  it("turns a page's debugger on only once the run stops, by default, and reads a page that answers then", async t => {
    const page = new FakePageDebugger(true, null);
    const opened: string[] = [];
    const reporter = new StuckTestReporter(new StuckTestLimits(50, 1_000, 200, 200), false, new ChromiumProcesses("/proc", "win32"));
    const project: IVitestTestProject = {
      config: { root: "/repository", testTimeout: 1_000, hookTimeout: 1_000 },
      browser: {
        provider: { getCDPSession: async (session: string) => {
          opened.push(session);
          return page;
        } },
        triggerCommand: async () => "done"
      }
    };
    let exited: () => void = () => undefined;
    const exiting = new Promise<void>(resolve => {
      exited = resolve;
    });
    const written: string[] = [];
    t.mock.method(console, "error", (text: string) => {
      written.push(text);
    });
    reporter.onInit({ config: { root: "/repository", reporters: [] }, exit: async () => exited() });
    reporter.onBrowserInit(project);
    await project.browser?.triggerCommand("readFile", { sessionId: "session", testPath: "/repository/waiting.spec.ts" });
    const before = [...opened];
    reporter.onTestRunStart([{ moduleId: "/repository/waiting.spec.ts", project }]);
    await exiting;
    const exitCode = process.exitCode;
    process.exitCode = undefined;

    assert.deepEqual([before, opened, exitCode, written.join("\n").split("\n").slice(1)], [[], ["session"], 1, [
      "  waiting.spec.ts",
      "Browser session session:",
      "  no command running",
      "  page: idle: no JavaScript ran within 200 ms of the debugger's pause, so it waits on something outside it",
      "Chromium's processes: read from /proc on Linux only"
    ]]);
  });

  it("names a read of Chromium's processes that runs past its limit, and stops the run all the same", async t => {
    const processes = new StalledProcesses(null);

    const run = await StoppedRun.ofAsync(t, new LimitedReporter(processes, processes.started));

    assert.equal(run.exitCode, 1);
    assert.deepEqual(run.lines, ["  waiting.spec.ts", "Chromium's processes: not read within 60000 ms"]);
  });

  it("names a read of Chromium's processes that fails, and stops the run all the same", async t => {
    const processes = new StalledProcesses(new Error("EACCES: permission denied, scandir '/proc'"));

    const run = await StoppedRun.ofAsync(t, new LimitedReporter(processes, new Promise<void>(() => undefined)));

    assert.equal(run.exitCode, 1);
    assert.deepEqual(run.lines, ["  waiting.spec.ts", "Chromium's processes: not read, Error: EACCES: permission denied, scandir '/proc'"]);
  });

  it("names a page that never yields as unread when its debugger turns on only once the run stops, as it does by default", async () => {
    const run = await StuckFixture.runAsync("busy");
    const lines = StuckFixture.linesOf(run);

    assert.deepEqual([run.exitCode, lines.includes("  busy.fixture.ts"),
      lines.some(t => t.startsWith("  page: unread: its debugger wasn't on within 5000 ms, as its main thread didn't answer"))], [1, true, true], run.text);
  });

  it("shows, on Linux, the busy page's renderer's main thread running, and says it reads the processes on Linux only elsewhere", async () => {
    const run = await StuckFixture.runAsync("busy");
    const lines = StuckFixture.linesOf(run);
    const renderer = lines.findIndex(t => /^ {2}renderer \d+:$/u.test(t));
    const running = lines.slice(renderer + 1).find(t => /^ {4}main thread .+ \d+: R, /u.test(t));
    const elsewhere = lines.includes("Chromium's processes: read from /proc on Linux only");
    const isLinux = process.platform === "linux";

    assert.deepEqual([renderer > 0, !Object.isUndefined(running), elsewhere], [isLinux, isLinux, !isLinux], run.text);
  });

  it("names the file of a test whose page never yields, with the page's stack when its debugger is on early, which names the test's line, and stops the run with exit code 1", async () => {
    const run = await StuckFixture.runAsync("busy", StuckFixture.ARMED_EARLY);
    const lines = StuckFixture.linesOf(run);

    // The browser sends a file's tests to Vitest's main process as they run, so a file whose first test stops its page is named alone. Vite serves the
    // file with a query after its path.
    assert.deepEqual([run.exitCode, lines.includes("  busy.fixture.ts"), lines.some(t => t.startsWith("  page: busy")),
      lines.some(t => /^ +at spinForever \(.+\/busy\.fixture\.ts(\?[^:]*)?:\d+:\d+\)$/u.test(t))], [1, true, true, true], run.text);
  });

  it("names a file whose import never settles, alone, once its load limit passes, and stops the run with exit code 1", async () => {
    const run = await StuckFixture.runAsync("loading", { NOLDOVA_STUCK_LOAD: "3000" });
    const lines = StuckFixture.linesOf(run);

    assert.deepEqual([run.exitCode, lines.includes("  loading.fixture.ts"), lines.some(t => t.startsWith("  loading.fixture.ts > "))], [1, true, false], run.text);
  });

  it("leaves a page whose debugger it turned on running past a debugger statement", async () => {
    const run = await StuckFixture.runAsync("debugger", StuckFixture.ARMED_EARLY);

    assert.equal(run.exitCode, 0, run.text);
  });
});
