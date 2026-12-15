/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import fs from "node:fs/promises";
import path from "node:path";

import Config from "../../noldova.ui.components.angular/scripts/config.ts";
import Script from "../../noldova.ui.components.angular/scripts/script.ts";
import { AngularCoverageReport } from "../../noldova.ui.components.angular/scripts/angular/angular-coverage-report.ts";
import { AngularTestReport } from "../../noldova.ui.components.angular/scripts/angular/angular-test-report.ts";
import { BrowserSessionStages } from "../../noldova.ui.components.angular/scripts/angular/browser-session-stages.ts";
import { TestTimes } from "../../noldova.ui.components.angular/scripts/angular/test-times.ts";
import { ProcessRunner } from "../../noldova.ui.components.angular/scripts/processes/process-runner.ts";
import { DocsSiteCheck } from "./docs-site-check.ts";
import { DocsPreparation } from "./docs/docs-preparation.ts";
import { DocsSymbols } from "./docs/docs-symbols.ts";

export class TestDocs extends Script {
  private static readonly ANGULAR_PROJECT: string = "docs";
  private static readonly ROOT: string = path.resolve(Config.ROOT);
  private static readonly BUILD_FOLDER: string = "_build";
  private static readonly ANGULAR_CLI_PATH: string = path.join(TestDocs.ROOT, "node_modules/@angular/cli/bin/ng.js");
  private static readonly ANGULAR_TEST_ARGUMENTS: readonly string[] = ["test", TestDocs.ANGULAR_PROJECT, "--reporters=verbose", "--reporters=json", "--output-file"];
  private static readonly REPORT_FILE: string = "../../_build/docs-tests.json";
  private static readonly DEPENDENCY_CACHE: string = "../../node_modules/.vite";
  private static readonly COVERAGE_FILE: string = "../../_build/angular-coverage/coverage-final.json";
  private static readonly COVERAGE_OWNER: string = "The docs site's";
  private static readonly BLANK_LINE: string = "";
  private static readonly SYMBOLS_TITLE: string = "The docs site's subset of the symbol font";
  private static readonly WORKSPACE_FOLDER: string = ".";
  private static readonly TEST_RUNNER: ProcessRunner = new ProcessRunner();
  private static readonly PLATFORM: NodeJS.Platform = "linux";
  private static readonly SUITE_OPTION: string = "--suite";
  private static readonly ACCEPTED_OPTIONS: readonly string[] = [TestDocs.SUITE_OPTION, "--skip-test-details", "--skip-coverage-details"];
  private static readonly BUILD_SCRIPT: string = "scripts/build-docs.ts";
  private static readonly SKIPPED_OFF_PLATFORM: string = "The docs site's build and tests run only on Linux; skipped.";
  private static readonly SKIPPED_FILTERED: string = "The docs site's build and tests skipped for a filtered run.";
  private static readonly SEPARATE_TEST_VARIABLE: string = "NOLDOVA_SEPARATE_TEST";
  private static readonly SEPARATE_TEST: string = "docs";
  private static readonly TRACE_VARIABLE: string = "NOLDOVA_STUCK_TRACE";
  private static readonly TRACED: string = "1";
  private static readonly SKIPPED_SEPARATE: string = "The docs site's build and tests skipped: they run in their own job, as npm run test:docs.";

  private readonly times: TestTimes = new TestTimes(path.join(TestDocs.ROOT, TestDocs.BUILD_FOLDER), TestDocs.ANGULAR_PROJECT);

  public override async runAsync(): Promise<void> {
    const arguments_ = process.argv.slice(2);
    await this.times.clearAsync();
    if (arguments_.includes(TestDocs.SUITE_OPTION)) {
      if (process.env[TestDocs.SEPARATE_TEST_VARIABLE] === TestDocs.SEPARATE_TEST) {
        await this.skipAsync(TestDocs.SKIPPED_SEPARATE);
        return;
      }
      if (process.platform !== TestDocs.PLATFORM) {
        await this.skipAsync(TestDocs.SKIPPED_OFF_PLATFORM);
        return;
      }
      if (arguments_.some(t => !TestDocs.ACCEPTED_OPTIONS.includes(t))) {
        await this.skipAsync(TestDocs.SKIPPED_FILTERED);
        return;
      }
      await this.executeProcessAsync(process.execPath, [path.resolve(TestDocs.BUILD_SCRIPT)], process.cwd());
    }
    await new DocsPreparation(TestDocs.ROOT).prepareAsync(process.stdout);
    const report = new AngularTestReport(TestDocs.WORKSPACE_FOLDER, TestDocs.ANGULAR_PROJECT);
    const specs = await report.listSpecFilesAsync();
    const file = path.resolve(TestDocs.REPORT_FILE);
    const coverage = new AngularCoverageReport(TestDocs.WORKSPACE_FOLDER, TestDocs.COVERAGE_FILE, TestDocs.COVERAGE_OWNER);
    await fs.rm(file, { force: true });
    await fs.rm(coverage.path, { force: true });
    await fs.rm(TestDocs.DEPENDENCY_CACHE, { recursive: true, force: true });
    // The kit's browser debug lines, so a stalled run's log shows how far each browser session got, its provider's and its socket's last events (#270),
    // and Chromium's own trace, which names what a stopped page waits on (#51).
    const stages = new BrowserSessionStages();
    const failed = await stages.runAsync(TestDocs.TEST_RUNNER, process.execPath, [TestDocs.ANGULAR_CLI_PATH, ...TestDocs.ANGULAR_TEST_ARGUMENTS, file], TestDocs.WORKSPACE_FOLDER,
      { ...process.env, [TestDocs.TRACE_VARIABLE]: TestDocs.TRACED }) !== 0;
    for (const line of stages.report())
      await this.writeLogAsync(line);
    if (!failed)
      await this.times.keepAsync(file);
    const findings = [...await report.checkAsync(file, specs), ...await coverage.listUnhitAsync()];
    for (const finding of findings)
      await this.writeLogAsync(finding);
    await this.writeLogAsync(TestDocs.BLANK_LINE);
    await this.writeLogAsync(TestDocs.SYMBOLS_TITLE);
    const isSubsetSound = await this.checkSubsetAsync();
    const site = new DocsSiteCheck(TestDocs.ROOT);
    await this.writeLogAsync(TestDocs.BLANK_LINE);
    await this.writeLogAsync(site.title);
    const isSiteSound = await site.runAsync(process.stdout);
    if (failed || findings.length > 0 || !isSubsetSound || !isSiteSound)
      process.exitCode = 1;
  }

  // A skipped run tells the timing check why it kept no times, so the check passes it rather than fail as if npm test never ran.
  private async skipAsync(why: string): Promise<void> {
    await this.writeLogAsync(why);
    await this.times.noteSkippedAsync(why);
  }

  private async checkSubsetAsync(): Promise<boolean> {
    try {
      await (await DocsSymbols.createAsync(TestDocs.ROOT)).checkAsync();
      return true;
    }
    catch (error) {
      if (!(error instanceof Error))
        throw error;
      await this.writeLogAsync(error.message);
      return false;
    }
  }
}

const test = new TestDocs();
await test.runAsEntryPointAsync();
