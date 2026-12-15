/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { describe, it, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";

import { BrowserCommandLog } from "../../scripts/angular/browser-command-log.ts";
import { ChromiumProcesses } from "../../scripts/angular/chromium-processes.ts";
import { ChromiumTrace } from "../../scripts/angular/chromium-trace.ts";
import type { IChromiumBrowser } from "../../scripts/angular/interfaces/i-chromium-browser.ts";
import type { IDebuggerPausedEvent } from "../../scripts/angular/interfaces/i-debugger-paused-event.ts";
import type { IDebuggerScriptParsedEvent } from "../../scripts/angular/interfaces/i-debugger-script-parsed-event.ts";
import type { INetworkRequestEvent } from "../../scripts/angular/interfaces/i-network-request-event.ts";
import type { IPageDebugger } from "../../scripts/angular/interfaces/i-page-debugger.ts";
import type { IVitestBrowser } from "../../scripts/angular/interfaces/i-vitest-browser.ts";
import type { IVitestBrowserProvider } from "../../scripts/angular/interfaces/i-vitest-browser-provider.ts";
import type { IVitestProjectConfig } from "../../scripts/angular/interfaces/i-vitest-project-config.ts";
import type { IVitestTestCase } from "../../scripts/angular/interfaces/i-vitest-test-case.ts";
import type { IVitestTestChildren } from "../../scripts/angular/interfaces/i-vitest-test-children.ts";
import type { IVitestTestModule } from "../../scripts/angular/interfaces/i-vitest-test-module.ts";
import type { IVitestTestProject } from "../../scripts/angular/interfaces/i-vitest-test-project.ts";
import { PageStack } from "../../scripts/angular/page-stack.ts";
import { StuckTestLimits } from "../../scripts/angular/stuck-test-limits.ts";
import StuckTestReporter from "../../scripts/angular/stuck-test-reporter.ts";
import type { ProcessResult } from "../../scripts/process-result.ts";
import { ProcessRunner } from "../../scripts/processes/process-runner.ts";
import { TraceEvents, TracingBrowser } from "./fixtures/tracing-browser.fixture.ts";

// Vitest's browser mode run on tests/fixtures/stuck-test/, with the reporter from its plugin and short limits.
class StuckFixture {
  public static readonly ARMED_EARLY: Readonly<Record<string, string>> = { NOLDOVA_STUCK_ARM_EARLY: "1" };

  private static readonly VITEST: string = fileURLToPath(new URL("../../../../node_modules/vitest/vitest.mjs", import.meta.url));
  private static readonly FOLDER: string = fileURLToPath(new URL("../fixtures/stuck-test/", import.meta.url));
  // Far past the fixture's limits, so a reporter that never fires fails the test rather than hang it.
  private static readonly RUN_LIMIT: number = 120_000;
  private static readonly WAIT_LIMIT: number = 10_000;

  public static async runAsync(name: string, settings: Readonly<Record<string, string>> = {}): Promise<ProcessResult> {
    return await new ProcessRunner().captureAsync(process.execPath, [StuckFixture.VITEST, "run", "--config", "vitest.config.mts"], StuckFixture.FOLDER,
      StuckFixture.RUN_LIMIT, { ...process.env, ...settings, NOLDOVA_STUCK_FIXTURE: name });
  }

  // Waits for something the given run does, and fails once the run ends or the limit passes without it.
  public static async untilAsync(isDone: () => boolean, run: Promise<StoppedRun>): Promise<void> {
    let ended = false;
    const end = (): void => {
      ended = true;
    };
    run.then(end, end);
    const deadline = performance.now() + StuckFixture.WAIT_LIMIT;
    while (!isDone()) {
      assert.ok(!ended, "the run ended before what the test waits for");
      assert.ok(performance.now() < deadline, `what the test waits for didn't come within ${StuckFixture.WAIT_LIMIT} ms`);
      await new Promise<void>(resolve => setTimeout(resolve, 5));
    }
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

// Chromium's processes that keep the names the report gives them.
class NamedProcesses extends ChromiumProcesses {
  public names: ReadonlyMap<number, string> = new Map();

  public override async describeAsync(_ancestor: number, names: ReadonlyMap<number, string> = new Map()): Promise<readonly string[]> {
    this.names = names;
    return ["the processes"];
  }
}

// A trace that counts its starts and keeps the names the report gives it.
class NamedTrace extends ChromiumTrace {
  public started: number = 0;
  public read: number = 0;
  public names: ReadonlyMap<number, string> = new Map();

  public override async startAsync(): Promise<void> {
    this.started++;
  }

  public override async describeAsync(names: ReadonlyMap<number, string>): Promise<readonly string[]> {
    this.names = names;
    this.read++;
    return [`the trace, read ${this.read}`];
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

// A browser provider that gives the given browser and opens each session's page as the given function does, when there is one.
class FakeProvider implements IVitestBrowserProvider {
  public readonly browser: IChromiumBrowser | null;
  public readonly getCDPSession: ((session: string) => Promise<IPageDebugger>) | undefined;

  public constructor(browser: IChromiumBrowser | null, openAsync?: (session: string) => Promise<IPageDebugger>) {
    this.browser = browser;
    this.getCDPSession = openAsync;
  }
}

// A project's browser that runs each command as the given function does. The reporter replaces how it runs them.
class FakeVitestBrowser implements IVitestBrowser {
  public readonly provider: IVitestBrowserProvider;
  public triggerCommand: (name: string) => unknown;

  public constructor(provider: IVitestBrowserProvider, trigger: (name: string) => unknown = () => "done") {
    this.provider = provider;
    this.triggerCommand = trigger;
  }
}

// A project whose tests and hooks have the given limit.
class WaitingProject implements IVitestTestProject {
  public readonly config: IVitestProjectConfig;
  public readonly browser: IVitestBrowser | undefined;

  public constructor(limit: number, browser?: IVitestBrowser) {
    this.config = { root: "/repository", testTimeout: limit, hookTimeout: limit };
    this.browser = browser;
  }

  // Runs a command of the session that loads the waiting file.
  public async commandAsync(name: string): Promise<void> {
    await this.browser?.triggerCommand(name, { sessionId: "session", testPath: "/repository/waiting.spec.ts" });
  }
}

// A test file whose tests Vitest's main process hasn't heard of.
class WaitingModule implements IVitestTestModule, IVitestTestChildren {
  public readonly type: "module" = "module";
  public readonly id: string = "waiting";
  public readonly moduleId: string = "/repository/waiting.spec.ts";
  public readonly relativeModuleId: string = "waiting.spec.ts";
  public readonly project: IVitestTestProject;
  public readonly children: IVitestTestChildren = this;

  public constructor(project: IVitestTestProject) {
    this.project = project;
  }

  public allTests(): readonly IVitestTestCase[] {
    return [];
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
    const project = new WaitingProject(1_000);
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
  private requested: ((event: INetworkRequestEvent) => void) | null = null;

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

  public on(event: "Debugger.scriptParsed", listener: (event: IDebuggerScriptParsedEvent) => void): unknown;
  public on(event: "Network.requestWillBeSent", listener: (event: INetworkRequestEvent) => void): unknown;
  public on(event: string, listener: ((event: IDebuggerScriptParsedEvent) => void) & ((event: INetworkRequestEvent) => void)): unknown {
    if (event === "Debugger.scriptParsed")
      this.parsed = listener;
    else
      this.requested = listener;
    return this;
  }

  // Sends the event of a request with the given id, as a page does once its network events are on.
  public request(requestId: string): void {
    this.requested?.({ requestId });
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
  it("names each session's running commands, oldest first, with what sent them and for how long, and forgets each that ended, but not the file that sent a session's last one", () => {
    const log = new BrowserCommandLog();
    log.start("__vitest_click", "first", "/repository/tests/a.spec.ts", 2_000);
    log.start("__vitest_viewport", "first", undefined, 1_000);
    const end = log.start("__vitest_viewport", "second", "/repository/tests/b.spec.ts", 1_500);
    end();

    assert.deepEqual([log.sessions(), log.describe("first", 3_500, t => t.replace("/repository/", "")), log.describe("second", 3_500, t => t), log.fileOf("second"), log.fileOf("third")], [
      ["first"],
      ["\"__vitest_viewport\" from the session's orchestrator, running for 2500 ms", "\"__vitest_click\" from tests/a.spec.ts, running for 1500 ms"],
      [],
      "/repository/tests/b.spec.ts",
      undefined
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
    const project = new WaitingProject(1_000, new FakeVitestBrowser(new FakeProvider(null, async session => {
      opened.push(session);
      return page;
    })));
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
    await project.commandAsync("readFile");
    const before = [...opened, ...page.sent];
    reporter.onTestRunStart([{ moduleId: "/repository/waiting.spec.ts", project }]);
    await exiting;
    const exitCode = process.exitCode;
    process.exitCode = undefined;

    assert.deepEqual([before, page.sent, exitCode, written.join("\n").split("\n").slice(1)], [
      ["session", "Network.enable"], ["Network.enable", "Debugger.enable", "Debugger.setBreakpointsActive {\"active\":false}", "Debugger.pause", "detach"], 1, [
      "  waiting.spec.ts",
      "Browser session session, waiting.spec.ts:",
      "  no command running",
      "  page: idle: no JavaScript ran within 200 ms of the debugger's pause, so it waits on something outside it",
      "Chromium's processes: read from /proc on Linux only"
    ]]);
    // Ends the wait for the page's first request, whose timer would hold this file's process for its whole limit.
    page.request("2844.7");
  });

  it("names a session's renderer process and test file beside its session, its process and its trace", async t => {
    const page = new FakePageDebugger(true, null);
    const processes = new NamedProcesses();
    const trace = new NamedTrace();
    const reporter = new StuckTestReporter(new StuckTestLimits(50, 1_000, 200, 200), false, processes, trace);
    const triggered: string[] = [];
    const project = new WaitingProject(1_000, new FakeVitestBrowser(new FakeProvider(new TracingBrowser([]), async () => page),
      name => triggered.push(`${name} after ${trace.started} start`)));
    reporter.onBrowserInit(project);
    await project.commandAsync("nameTestFile");
    await new Promise(resolve => setImmediate(resolve));
    page.request("2844.7");

    const run = await StoppedRun.ofAsync(t, reporter);

    const names = new Map([[2844, ", session session, waiting.spec.ts"]]);
    assert.deepEqual([triggered, run.exitCode, run.lines, processes.names, trace.names], [["nameTestFile after 1 start"], 1, [
      "  waiting.spec.ts",
      "Browser session session, waiting.spec.ts, renderer 2844:",
      "  no command running",
      "  page: idle: no JavaScript ran within 200 ms of the debugger's pause, so it waits on something outside it",
      "the trace, read 1",
      "the processes"
    ], names, names]);
  });

  it("reads the trace as soon as a file is silent for the trace's limit, again once it was heard since, and gives the last at the stop", async t => {
    const trace = new NamedTrace();
    const reporter = new StuckTestReporter(new StuckTestLimits(20, 400, 60_000, 200, 60), false, new NamedProcesses(), trace);
    const module = new WaitingModule(new WaitingProject(100));
    reporter.onTestModuleQueued(module);
    const stopped = StoppedRun.ofAsync(t, reporter);
    await StuckFixture.untilAsync(() => trace.read === 1, stopped);
    reporter.onTestModuleCollected(module);

    const run = await stopped;

    assert.deepEqual([run.lines, trace.read], [["  waiting.spec.ts", "the trace, read 2", "the processes"], 2]);
  });

  it("reads the trace of a file that went quiet, was heard again and then stopped, without another command between", async t => {
    const browser = new TracingBrowser([TraceEvents.stalled("Slow", 3), TraceEvents.stalled("Stopped", 9)]);
    const reporter = new StuckTestReporter(new StuckTestLimits(20, 400, 60_000, 200, 60), false, new NamedProcesses(), new ChromiumTrace());
    const project = new WaitingProject(100, new FakeVitestBrowser(new FakeProvider(browser)));
    const module = new WaitingModule(project);
    reporter.onBrowserInit(project);
    await project.commandAsync("nameTestFile");
    reporter.onTestModuleQueued(module);
    const stopped = StoppedRun.ofAsync(t, reporter);
    await StuckFixture.untilAsync(() => browser.count("Tracing.start") === 2, stopped);
    reporter.onTestModuleCollected(module);

    const run = await stopped;

    assert.deepEqual([browser.count("Tracing.end"), run.lines.slice(-4)], [2, ["  Renderer 30:", "    main thread:", "      Stopped, for 9000 ms", "the processes"]]);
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
    const renderer = lines.findIndex(t => /^ {2}renderer \d+, session [\w-]+:$/u.test(t));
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

  it("names, from Chromium's trace, the request a page's main thread waits on, though its debugger never turns on", async () => {
    const server = createServer(() => undefined);
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    const port = Object.isNull(address) || Object.isString(address) ? 0 : address.port;
    let run: ProcessResult;
    try {
      run = await StuckFixture.runAsync("request", { NOLDOVA_STUCK_TRACE: "1", NOLDOVA_STUCK_ADDRESS: `http://127.0.0.1:${port}/never` });
    }
    finally {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
    }
    const lines = StuckFixture.linesOf(run);
    const session = lines.map(t => /^Browser session .+, request\.fixture\.ts, renderer (\d+):$/u.exec(t)?.[1]).find(t => !Object.isUndefined(t));
    const renderer = lines.findIndex(t => t.startsWith(`  Renderer ${session}, session `) && t.endsWith(", request.fixture.ts:"));
    const work = lines.slice(renderer + 1).slice(0, lines.slice(renderer + 1).findIndex(t => /^ {0,2}\S/u.test(t)));

    assert.deepEqual([run.exitCode, renderer > 0, work.includes("    main thread:"), work.some(t => t.includes(`127.0.0.1:${port}/never`))], [1, true, true, true], run.text);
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
