/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import path from "node:path";

import "@noldova/context.core";

import { PlaywrightBrowserProvider } from "@vitest/browser-playwright";
import type { Page } from "playwright";
import type { BrowserCommands } from "vitest/browser";
import type { BrowserCommandContext, ReportedHookContext, Reporter, TestCase, TestModule, TestProject, TestSpecification, TestSuite, Vitest } from "vitest/node";

import { BrowserCommandLog } from "./browser-command-log.ts";
import { HeardModule } from "./heard-module.ts";
import { PageStack } from "./page-stack.ts";

export interface IStuckTestLimits {
  // How often the reporter checks the files.
  readonly check: number;
  // How long past the longer of its file's test limit and the hook limit a file may stay silent.
  readonly margin: number;
  // How long a file may load, and the whole run stay silent before any file runs.
  readonly load: number;
  // How long each page has to answer the debugger.
  readonly debugger: number;
}

// Vitest's own test and hook limits are timers in the browser page, which can't fire while the page doesn't answer, and the page sends its tests'
// progress from a timer too, so a stopped page holds the run silent until the job's limit (#270). This reporter, in Vitest's main process, names each
// file that stays silent past its limits, with its first unfinished test, the browser commands each session still runs and what each page's main
// thread does, and stops the run with exit code 1. Its shape and limits come from Noldova's Git repository's stuck test reporter.
export default class StuckTestReporter implements Reporter {
  // The load limit is over three times the longest start before a part's first file, 30.6 s on macOS x64 in main's last three runs of 2026-11-30.
  public static readonly LIMITS: IStuckTestLimits = { check: 5_000, margin: 30_000, load: 100_000, debugger: 5_000 };
  private static readonly FAILURE_EXIT_CODE: number = 1;
  private static readonly RUN_MODES: readonly string[] = ["run", "only"];
  private static readonly PENDING: "pending" = "pending";
  private static readonly MODULE: "module" = "module";
  private static readonly SEPARATOR: string = "/";

  private readonly limits: IStuckTestLimits;
  private readonly modules: Map<string, HeardModule> = new Map();
  private readonly unfinished: Map<string, TestSpecification> = new Map();
  private readonly commands: BrowserCommandLog = new BrowserCommandLog();
  private readonly stack: PageStack;
  private heard: number = performance.now();
  private vitest: Vitest | null = null;
  private timer: NodeJS.Timeout | null = null;

  // Vitest gives a reporter it loads by path the options beside the path, or none, which Angular's builder passes as an empty object.
  public constructor(limits: Partial<IStuckTestLimits> = {}) {
    this.limits = { ...StuckTestReporter.LIMITS, ...limits };
    this.stack = new PageStack(this.limits.debugger);
  }

  public onInit(vitest: Vitest): void {
    this.vitest = vitest;
    this.timer = setInterval(() => this.check(), this.limits.check);
    this.timer.unref();
  }

  // Every command a page sends runs through its project's triggerCommand, which Vitest looks up on each call, so a wrapper records each one, and
  // turns on the debugger of each new page while it still answers.
  public onBrowserInit(project: TestProject): void {
    const browser = project.browser;
    if (Object.isUndefined(browser))
      return;
    const trigger = browser.triggerCommand.bind(browser);
    browser.triggerCommand = <K extends keyof BrowserCommands>(name: K, context: BrowserCommandContext, ...payload: Parameters<BrowserCommands[K]>): ReturnType<BrowserCommands[K]> => {
      const end = this.commands.start(String(name), context.sessionId, context.testPath, performance.now());
      this.armPages();
      try {
        const result = trigger(name, context, ...payload);
        void Promise.resolve(result).then(end, end);
        return result;
      }
      catch (error) {
        end();
        throw error;
      }
    };
  }

  public onTestRunStart(specifications: readonly TestSpecification[]): void {
    for (const specification of specifications)
      this.unfinished.set(specification.moduleId, specification);
    this.heard = performance.now();
  }

  public onTestModuleQueued(testModule: TestModule): void {
    this.modules.set(testModule.id, new HeardModule(testModule, performance.now()));
    this.heard = performance.now();
  }

  public onTestModuleCollected(testModule: TestModule): void {
    this.hear(testModule);
  }

  public onTestModuleEnd(testModule: TestModule): void {
    this.modules.delete(testModule.id);
    this.unfinished.delete(testModule.moduleId);
    this.heard = performance.now();
  }

  public onTestSuiteReady(testSuite: TestSuite): void {
    this.hear(testSuite.module);
  }

  public onTestSuiteResult(testSuite: TestSuite): void {
    this.hear(testSuite.module);
  }

  public onTestCaseReady(testCase: TestCase): void {
    this.hear(testCase.module);
  }

  public onTestCaseResult(testCase: TestCase): void {
    this.hear(testCase.module);
  }

  public onHookStart(hook: ReportedHookContext): void {
    this.hear(StuckTestReporter.moduleOf(hook.entity));
  }

  public onHookEnd(hook: ReportedHookContext): void {
    this.hear(StuckTestReporter.moduleOf(hook.entity));
  }

  public onTestRunEnd(): void {
    this.stop();
    this.modules.clear();
    this.unfinished.clear();
  }

  private static moduleOf(entity: TestCase | TestSuite | TestModule): TestModule {
    return entity.type === StuckTestReporter.MODULE ? entity : entity.module;
  }

  private static nextTest(testModule: TestModule): TestCase | undefined {
    return [...testModule.children.allTests(StuckTestReporter.PENDING)].find(t => StuckTestReporter.RUN_MODES.includes(t.options.mode));
  }

  private static nameOf(testModule: TestModule): string {
    const next = StuckTestReporter.nextTest(testModule);
    return Object.isUndefined(next) ? testModule.relativeModuleId : `${testModule.relativeModuleId} > ${next.fullName}`;
  }

  private static relativeOf(root: string, file: string): string {
    return path.relative(root, file).replaceAll(path.sep, StuckTestReporter.SEPARATOR);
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

  private hear(testModule: TestModule): void {
    this.heard = performance.now();
    const module = this.modules.get(testModule.id);
    if (Object.isUndefined(module))
      return;
    module.heard = performance.now();
    module.isLoaded = true;
  }

  private check(): void {
    this.armPages();
    const now = performance.now();
    const quiet = [...this.modules.values()].filter(t => this.isQuiet(t, now)).map(t => StuckTestReporter.nameOf(t.module));
    const stuck = quiet.length === 0 && this.isSilent(now) ? [...this.unfinished.values()].map(t => StuckTestReporter.relativeOf(t.project.config.root, t.moduleId)) : quiet;
    const vitest = this.vitest;
    if (stuck.length === 0 || Object.isNull(vitest))
      return;
    this.stop();
    void this.stopRunAsync(vitest, stuck);
  }

  private async stopRunAsync(vitest: Vitest, stuck: readonly string[]): Promise<void> {
    const sessions = await this.describeSessionsAsync(vitest);
    console.error([
      `No word for ${this.limits.margin} ms past a test's or hook's time limit, or for ${this.limits.load} ms while the run starts or a file loads, so the run stops; each file with its first unfinished test:`,
      ...stuck.map(t => `  ${t}`),
      ...sessions
    ].join("\n"));
    process.exitCode = StuckTestReporter.FAILURE_EXIT_CODE;
    await vitest.exit(true);
  }

  private static pagesOf(vitest: Vitest): readonly { readonly session: string; readonly page: Page }[] {
    return vitest.projects.flatMap(project => {
      const provider = project.browser?.provider;
      return provider instanceof PlaywrightBrowserProvider ? [...provider.pages].map(([session, page]) => ({ session, page })) : [];
    });
  }

  private armPages(): void {
    if (Object.isNull(this.vitest))
      return;
    for (const { page } of StuckTestReporter.pagesOf(this.vitest))
      void this.stack.armAsync(page);
  }

  // Each browser session's running commands and what its page's main thread does, read from all pages at once.
  private async describeSessionsAsync(vitest: Vitest): Promise<readonly string[]> {
    const now = performance.now();
    const pages = StuckTestReporter.pagesOf(vitest);
    const sessions = [...new Set([...pages.map(t => t.session), ...this.commands.sessions()])];
    const states = new Map(await Promise.all(pages.map(async t => [t.session, await this.stack.readAsync(t.page)] as const)));
    return sessions.flatMap(session => {
      const commands = this.commands.describe(session, now, t => StuckTestReporter.relativeOf(vitest.config.root, t));
      return [
        `Browser session ${session}:`,
        commands.length === 0 ? "  no command running" : `  commands running: ${commands.join("; ")}`,
        ...(states.get(session) ?? ["no page"]).map((t, index) => index === 0 ? `  page: ${t}` : `  ${t}`)
      ];
    });
  }

  private stop(): void {
    if (!Object.isNull(this.timer))
      clearInterval(this.timer);
    this.timer = null;
  }
}
