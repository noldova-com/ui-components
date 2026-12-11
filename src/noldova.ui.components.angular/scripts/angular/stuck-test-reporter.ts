/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import "@noldova/context.core";

import { BrowserCommandLog } from "./browser-command-log.ts";
import { ChromiumProcesses } from "./chromium-processes.ts";
import { HeardModule } from "./heard-module.ts";
import type { IVitestBrowser } from "./interfaces/i-vitest-browser.ts";
import type { IVitestCommandContext } from "./interfaces/i-vitest-command-context.ts";
import type { IVitestHook } from "./interfaces/i-vitest-hook.ts";
import type { IVitestInstance } from "./interfaces/i-vitest-instance.ts";
import type { IVitestTestCase } from "./interfaces/i-vitest-test-case.ts";
import type { IVitestTestModule } from "./interfaces/i-vitest-test-module.ts";
import type { IVitestTestProject } from "./interfaces/i-vitest-test-project.ts";
import type { IVitestTestSpecification } from "./interfaces/i-vitest-test-specification.ts";
import type { IVitestTestSuite } from "./interfaces/i-vitest-test-suite.ts";
import { PageStack } from "./page-stack.ts";
import { StuckTestLimits } from "./stuck-test-limits.ts";

// Vitest's own test and hook limits are timers in the browser page, which can't fire while the page doesn't answer, and the page sends its tests'
// progress from a timer too, so a stopped page holds the run silent until the job's limit (#270). This reporter, in Vitest's main process, names each
// file that stays silent past its limits, with its first unfinished test, the browser commands each session still runs and what each page's main
// thread does, and stops the run with exit code 1. Its shape and limits come from Noldova's Git repository's stuck test reporter; StuckTestPlugin
// adds it to a run. It reads Vitest's objects through interfaces of its own, as Vitest's types bring in the browser's, which the scripts' compile
// leaves out.
export default class StuckTestReporter {
  private static readonly FAILURE_EXIT_CODE: number = 1;
  private static readonly RUN_MODES: readonly string[] = ["run", "only"];
  private static readonly PENDING: "pending" = "pending";
  private static readonly MODULE: "module" = "module";
  private static readonly SEPARATOR: string = "/";
  // A renderer's native stack tools run one after another, each for at most 10 s, and the renderers are read together.
  private static readonly PROCESSES_LIMIT: number = 60_000;
  private static readonly PROCESSES_LATE: string = "Chromium's processes: not read within %d ms";
  private static readonly PROCESSES_FAILED: string = "Chromium's processes: not read, ";

  private readonly limits: StuckTestLimits;
  private readonly isArmedEarly: boolean;
  private readonly browsers: Map<string, IVitestBrowser> = new Map();
  private readonly modules: Map<string, HeardModule> = new Map();
  private readonly unfinished: Map<string, IVitestTestSpecification> = new Map();
  private readonly commands: BrowserCommandLog = new BrowserCommandLog();
  private readonly stack: PageStack;
  private readonly processes: ChromiumProcesses;
  private heard: number = performance.now();
  private vitest: IVitestInstance | null = null;
  private timer: NodeJS.Timeout | null = null;

  // A page's debugger costs the run time while it is on, so by default it is turned on only once the run stops, when a busy page no longer answers;
  // early arming turns each on before its session's first command, which reads a busy page's JavaScript stack too. Chromium's processes are read
  // once the pages' report is written, so a native stack tool that stops a renderer doesn't hold a page's debugger, and the report stands even if
  // reading them never ends; a read that fails or runs past its limit is named in one line, and the run stops all the same.
  public constructor(limits: StuckTestLimits = StuckTestLimits.DEFAULT, isArmedEarly: boolean = false, processes: ChromiumProcesses = new ChromiumProcesses()) {
    this.limits = limits;
    this.isArmedEarly = isArmedEarly;
    this.stack = new PageStack(this.limits.pause);
    this.processes = processes;
  }

  public onInit(vitest: IVitestInstance): void {
    this.vitest = vitest;
    this.timer = setInterval(() => this.check(), this.limits.check);
    this.timer.unref();
  }

  // Every command a page sends runs through its project's triggerCommand, which Vitest looks up on each call and awaits, so a wrapper records each
  // one and its session's browser, and, when arming early, runs a session's first command once its page's debugger is on, while the page, which
  // awaits the command, still answers.
  public onBrowserInit(project: IVitestTestProject): void {
    const browser = project.browser;
    if (Object.isUndefined(browser))
      return;
    const trigger = browser.triggerCommand.bind(browser);
    browser.triggerCommand = async (name: string, context: IVitestCommandContext, ...payload: unknown[]): Promise<unknown> => {
      const end = this.commands.start(name, context.sessionId, context.testPath, performance.now());
      this.browsers.set(context.sessionId, browser);
      try {
        if (this.isArmedEarly)
          await this.armAsync(browser, context.sessionId);
        return await trigger(name, context, ...payload);
      }
      finally {
        end();
      }
    };
  }

  public onTestRunStart(specifications: readonly IVitestTestSpecification[]): void {
    for (const specification of specifications)
      this.unfinished.set(specification.moduleId, specification);
    this.heard = performance.now();
  }

  public onTestModuleQueued(testModule: IVitestTestModule): void {
    this.modules.set(testModule.id, new HeardModule(testModule, performance.now()));
    this.heard = performance.now();
  }

  public onTestModuleCollected(testModule: IVitestTestModule): void {
    this.hear(testModule);
  }

  public onTestModuleEnd(testModule: IVitestTestModule): void {
    this.modules.delete(testModule.id);
    this.unfinished.delete(testModule.moduleId);
    this.heard = performance.now();
  }

  public onTestSuiteReady(testSuite: IVitestTestSuite): void {
    this.hear(testSuite.module);
  }

  public onTestSuiteResult(testSuite: IVitestTestSuite): void {
    this.hear(testSuite.module);
  }

  public onTestCaseReady(testCase: IVitestTestCase): void {
    this.hear(testCase.module);
  }

  public onTestCaseResult(testCase: IVitestTestCase): void {
    this.hear(testCase.module);
  }

  public onHookStart(hook: IVitestHook): void {
    this.hear(StuckTestReporter.moduleOf(hook.entity));
  }

  public onHookEnd(hook: IVitestHook): void {
    this.hear(StuckTestReporter.moduleOf(hook.entity));
  }

  public onTestRunEnd(): void {
    this.stop();
    this.modules.clear();
    this.unfinished.clear();
  }

  private static moduleOf(entity: IVitestTestCase | IVitestTestSuite | IVitestTestModule): IVitestTestModule {
    return entity.type === StuckTestReporter.MODULE ? entity : entity.module;
  }

  private static nextTest(testModule: IVitestTestModule): IVitestTestCase | undefined {
    return [...testModule.children.allTests(StuckTestReporter.PENDING)].find(t => StuckTestReporter.RUN_MODES.includes(t.options.mode));
  }

  private static nameOf(testModule: IVitestTestModule): string {
    const next = StuckTestReporter.nextTest(testModule);
    return Object.isUndefined(next) ? testModule.relativeModuleId : `${testModule.relativeModuleId} > ${next.fullName}`;
  }

  private static relativeOf(root: string, file: string): string {
    return path.relative(root, file).replaceAll(path.sep, StuckTestReporter.SEPARATOR);
  }

  private async armAsync(browser: IVitestBrowser, session: string): Promise<void> {
    const provider = browser.provider;
    const getCDPSession = provider?.getCDPSession;
    if (!Object.isUndefined(provider) && !Object.isUndefined(getCDPSession))
      await this.stack.armAsync(session, () => getCDPSession.call(provider, session));
  }

  private isQuiet(module: HeardModule, now: number): boolean {
    if (!module.isLoaded)
      return now - module.heard > this.limits.load;
    const testLimit = StuckTestReporter.nextTest(module.module)?.options.timeout ?? module.module.project.config.testTimeout;
    const hookLimit = module.module.project.config.hookTimeout;
    return now - module.heard > Math.max(testLimit, hookLimit) + this.limits.margin;
  }

  private isSilent(now: number): boolean {
    return this.modules.size === 0 && this.unfinished.size > 0 && now - this.heard > this.limits.load;
  }

  private hear(testModule: IVitestTestModule): void {
    this.heard = performance.now();
    const module = this.modules.get(testModule.id);
    if (Object.isUndefined(module))
      return;
    module.heard = performance.now();
    module.isLoaded = true;
  }

  private check(): void {
    const now = performance.now();
    const quiet = [...this.modules.values()].filter(t => this.isQuiet(t, now)).map(t => StuckTestReporter.nameOf(t.module));
    const stuck = quiet.length === 0 && this.isSilent(now) ? [...this.unfinished.values()].map(t => StuckTestReporter.relativeOf(t.project.config.root, t.moduleId)) : quiet;
    const vitest = this.vitest;
    if (stuck.length === 0 || Object.isNull(vitest))
      return;
    this.stop();
    void this.stopRunAsync(vitest, stuck);
  }

  private async stopRunAsync(vitest: IVitestInstance, stuck: readonly string[]): Promise<void> {
    const now = performance.now();
    const sessions = [...new Set([...this.browsers.keys(), ...this.stack.sessions(), ...this.commands.sessions()])];
    const described = await Promise.all(sessions.map(t => this.describeSessionAsync(vitest, t, now)));
    console.error([
      `No word for ${this.limits.margin} ms past a test's or hook's time limit, or for ${this.limits.load} ms while the run starts or a file loads, so the run stops; each file with its first unfinished test:`,
      ...stuck.map(t => `  ${t}`),
      ...described.flat()
    ].join("\n"));
    process.exitCode = StuckTestReporter.FAILURE_EXIT_CODE;
    console.error((await this.describeProcessesAsync()).join("\n"));
    await vitest.exit(true);
  }

  // Waits out the limit on reading Chromium's processes, or ends once the given signal aborts.
  protected async processesLimitAsync(signal: AbortSignal): Promise<void> {
    await delay(StuckTestReporter.PROCESSES_LIMIT, undefined, { signal });
  }

  private async describeProcessesAsync(): Promise<readonly string[]> {
    const read = new AbortController();
    const late = [StuckTestReporter.PROCESSES_LATE.replace("%d", String(StuckTestReporter.PROCESSES_LIMIT))];
    try {
      return await Promise.race([this.processes.describeAsync(process.pid), this.processesLimitAsync(read.signal).then(() => late)]);
    } catch (error) {
      return [`${StuckTestReporter.PROCESSES_FAILED}${String(error)}`];
    } finally {
      read.abort();
    }
  }

  // A browser session's running commands and what its page's main thread does.
  private async describeSessionAsync(vitest: IVitestInstance, session: string, now: number): Promise<readonly string[]> {
    const commands = this.commands.describe(session, now, t => StuckTestReporter.relativeOf(vitest.config.root, t));
    const browser = this.browsers.get(session);
    if (!this.isArmedEarly && !Object.isUndefined(browser))
      void this.armAsync(browser, session);
    const page = await this.stack.readAsync(session);
    return [
      `Browser session ${session}:`,
      commands.length === 0 ? "  no command running" : `  commands running: ${commands.join("; ")}`,
      ...page.map((t, index) => index === 0 ? `  page: ${t}` : `  ${t}`)
    ];
  }

  private stop(): void {
    if (!Object.isNull(this.timer))
      clearInterval(this.timer);
    this.timer = null;
  }
}
