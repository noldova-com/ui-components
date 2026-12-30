/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import fs from "node:fs/promises";
import path from "node:path";

import "@noldova/context.core";

import { AngularCoverageReport } from "./angular/angular-coverage-report.ts";
import { AngularTestReport } from "./angular/angular-test-report.ts";
import { BrowserSessionStages } from "./angular/browser-session-stages.ts";
import { CoverageMerge } from "./angular/coverage-merge.ts";
import { SpecTimes } from "./angular/spec-times.ts";
import { TestTimes } from "./angular/test-times.ts";
import { AngularNewestCheck } from "./checks/angular-newest-check.ts";
import { BrowserApiCheck } from "./checks/browser-api-check.ts";
import { FailureScreenshotCheck } from "./checks/failure-screenshot-check.ts";
import { IconFontCheck } from "./checks/icon-font-check.ts";
import { IconNamesCheck } from "./checks/icon-names-check.ts";
import type { ICheck } from "./checks/interfaces/i-check.ts";
import { KitBundleCheck } from "./checks/kit-bundle-check.ts";
import { KitCopiesCheck } from "./checks/kit-copies-check.ts";
import { KitManifestCheck } from "./checks/kit-manifest-check.ts";
import { NativeElementAssertionCheck } from "./checks/native-element-assertion-check.ts";
import { OnPushCheck } from "./checks/on-push-check.ts";
import { PageClassCheck } from "./checks/page-class-check.ts";
import { PartGlyphsCheck } from "./checks/part-glyphs-check.ts";
import { PollBoundCheck } from "./checks/poll-bound-check.ts";
import { ProductNamesCheck } from "./checks/product-names-check.ts";
import CommandFailedException from "./command-failed.exception.ts";
import Config from "./config.ts";
import { FailureList } from "./failure-list.ts";
import { IsolatedSpecs } from "../tests/fixtures/isolated-specs.ts";
import { LayoutTraceSuite } from "../tests/fixtures/layout-trace-suite.ts";
import { ProcessRunner } from "./processes/process-runner.ts";
import { TemporaryFolder } from "./processes/temporary-folder.ts";
import Script from "./script.ts";
import { TestShard } from "./test-shard.ts";

export class Test extends Script {
  private static readonly BLANK_LINE: string = "";
  private static readonly FILTERED_COVERAGE_SKIPPED: string = "Coverage gates, the nativeElement assertions check, the OnPush strategies check, the poll and test limits check, the Failure screenshots check, the Kit bundles, the Kit copies, the Kit manifest and Angular's newest skipped for a filtered run.";
  private static readonly NO_TEST_MATCHED: string = "No test matched the filters.";
  private static readonly NODE_TESTS_TITLE: string = "The Node.js tests";
  private static readonly ANGULAR_TESTS_TITLE: string = "The Angular tests";
  private static readonly COVERAGE_TITLE: string = "The Angular tests' coverage";
  private static readonly FILTERS_TITLE: string = "The filters";
  private static readonly ROOT: string = path.resolve(Config.ROOT);
  private static readonly BUILD_FOLDER: string = "_build";
  private static readonly NODE_TESTS_FOLDER: string = "tests/node";
  private static readonly NODE_TEST_FILE: string = ".test.ts";
  private static readonly NODE_FAILURES_FILE: string = path.join(Test.ROOT, Test.BUILD_FOLDER, "node-test-failures.txt");
  private static readonly NODE_TEST_OPTIONS: readonly string[] = ["--import", "./scripts/source-imports.ts", "--test",
    "--test-reporter=spec", "--test-reporter-destination=stdout",
    "--test-reporter=./scripts/node-test-failures.ts", `--test-reporter-destination=${Test.NODE_FAILURES_FILE}`];
  // The Node.js code's own coverage gate, which a whole run and a shard's first part keep: every line, branch and function of the
  // Node.js entry's code, which no Angular spec loads.
  private static readonly NODE_COVERAGE_OPTIONS: readonly string[] = [
    "--experimental-test-coverage",
    "--test-coverage-include=src/symbols/**/*.ts",
    "--test-coverage-include=src/api/symbols.ts",
    "--test-coverage-include=src/app/exceptions/material-symbols.exception.ts",
    "--test-coverage-include=src/testing/node/**/*.ts",
    "--test-coverage-include=src/api/testing-node.ts",
    "--test-coverage-lines=100",
    "--test-coverage-branches=100",
    "--test-coverage-functions=100"
  ];
  private static readonly KIT_CHECK_PLATFORM: NodeJS.Platform = "linux";
  private static readonly KIT_CHECK_ARCHITECTURE: NodeJS.Architecture = "x64";
  private static readonly KIT_CHECKS_SKIPPED: string = "The Kit bundles, the Kit copies, the Kit manifest and Angular's newest run only on Linux x64; skipped.";
  private static readonly OPTION_PREFIX: string = "--";
  private static readonly ACCEPTED_OPTIONS: readonly string[] = ["--skip-test-details", "--skip-coverage-details"];
  private static readonly PART_RUNNER: ProcessRunner = new ProcessRunner();
  private static readonly ANGULAR_CLI_PATH: string = path.join(Test.ROOT, "node_modules/@angular/cli/bin/ng.js");
  private static readonly ANGULAR_PROJECT: string = "components";
  private static readonly ANGULAR_TEST_ARGUMENTS: readonly string[] = ["test", Test.ANGULAR_PROJECT, "--reporters=default", "--reporters=json", "--output-file"];
  private static readonly ANGULAR_REPORT_FILE: string = "../../_build/angular-tests.json";
  private static readonly ANGULAR_COVERAGE_FILE: string = "../../_build/angular-coverage/coverage-final.json";
  private static readonly COVERAGE_OWNER: string = "The kit's";
  private static readonly ANGULAR_SELECTION_OPTIONS: readonly string[] = ["--no-coverage"];
  private static readonly ANGULAR_PART_OPTIONS: readonly string[] = ["--configuration=part"];
  private static readonly ANGULAR_INCLUDE_OPTION: string = "--include";
  private static readonly ANGULAR_FILTER_OPTION: string = "--filter";
  private static readonly ANGULAR_EXCLUDE_OPTION: string = "--exclude";
  private static readonly ANGULAR_ISOLATE_OPTION: string = "--isolate";
  private static readonly ISOLATED_SPECS: readonly string[] = IsolatedSpecs.files;
  private static readonly TRACED_SUITE: string = LayoutTraceSuite.title;
  private static readonly TRACED_MARK: string = LayoutTraceSuite.mark;
  private static readonly UNTRACED_FILTER: string = LayoutTraceSuite.untracedFilter;
  private static readonly TRACED_PART: string = "part-2";
  private static readonly UNTRACED_PART: string = "part-1";
  private static readonly ISOLATED_PART: string = "part-3";
  private static readonly PARTS_PREFIX: string = "kit-coverage-parts-";
  private static readonly COVERAGE_PART_FILE: string = "coverage-final.json";
  private static readonly DEPENDENCY_CACHE: string = "../../node_modules/.vite";
  private static readonly WORKSPACE_FOLDER: string = ".";
  private static readonly KIT_FOLDER: string = `src/${Config.KIT_INFO.path}`;

  private readonly report: AngularTestReport = new AngularTestReport(Test.WORKSPACE_FOLDER, Test.ANGULAR_PROJECT);
  private readonly coverage: AngularCoverageReport = new AngularCoverageReport(Test.WORKSPACE_FOLDER, Test.ANGULAR_COVERAGE_FILE, Test.COVERAGE_OWNER);
  private readonly times: TestTimes = new TestTimes(path.join(Test.ROOT, Test.BUILD_FOLDER), Test.ANGULAR_PROJECT);
  private readonly failures: FailureList = new FailureList();

  public override async runAsync(): Promise<void> {
    try {
      await this.runTestsAsync();
    }
    finally {
      for (const line of this.failures.report())
        await this.writeLogAsync(line);
      if (!this.failures.isEmpty)
        process.exitCode = 1;
    }
  }

  private async runTestsAsync(): Promise<void> {
    const filters: string[] = [];
    let shard: TestShard | null = null;
    for (const argument of process.argv.slice(2)) {
      if (Test.ACCEPTED_OPTIONS.includes(argument))
        continue;
      const named = TestShard.parse(argument);
      if (!Object.isNull(named) && Object.isNull(shard)) {
        shard = named;
        continue;
      }
      if (argument.startsWith(Test.OPTION_PREFIX)) {
        await this.writeLogAsync(Test.unknownOption(argument));
        process.exitCode = 1;
        return;
      }
      filters.push(argument);
    }

    const isFiltered = filters.length > 0;
    if (!isFiltered && (Object.isNull(shard) || shard.part === 1)) {
      await this.runCheckAsync(new NativeElementAssertionCheck(Test.ROOT));
      await this.runCheckAsync(new BrowserApiCheck(Test.ROOT));
      await this.runCheckAsync(new PageClassCheck(Test.ROOT));
      await this.runCheckAsync(new OnPushCheck(Test.ROOT, new ProcessRunner()));
      await this.runCheckAsync(new ProductNamesCheck(Test.ROOT, new ProcessRunner()));
      await this.runCheckAsync(new PollBoundCheck(Test.ROOT));
      await this.runCheckAsync(new IconNamesCheck(Test.ROOT));
      await this.runCheckAsync(new IconFontCheck(Test.ROOT));
      await this.runCheckAsync(new PartGlyphsCheck(Test.ROOT));
      await this.runCheckAsync(new FailureScreenshotCheck(Test.ROOT, new ProcessRunner()));
      if (process.platform === Test.KIT_CHECK_PLATFORM && process.arch === Test.KIT_CHECK_ARCHITECTURE) {
        await this.runCheckAsync(new KitBundleCheck(Test.ROOT, new ProcessRunner()));
        await this.runCheckAsync(new KitCopiesCheck(Test.ROOT, new ProcessRunner(), new TemporaryFolder()));
        await this.runCheckAsync(new KitManifestCheck(Test.ROOT, new TemporaryFolder()));
        await this.runCheckAsync(new AngularNewestCheck(Test.ROOT, new ProcessRunner()));
      }
      else {
        await this.writeLogAsync(Test.BLANK_LINE);
        await this.writeLogAsync(Test.KIT_CHECKS_SKIPPED);
      }
    }
    const nodeTests = await this.runNodeTestsAsync(filters, shard);
    const selected = await this.runAngularTestsAsync(filters, shard);

    if (!Object.isNull(shard))
      await this.writeLogAsync(Test.partRun(shard.part, shard.parts, selected));
    if (isFiltered) {
      await this.writeLogAsync(Test.FILTERED_COVERAGE_SKIPPED);
      if (selected + nodeTests === 0)
        await this.reportAsync(Test.FILTERS_TITLE, Test.NO_TEST_MATCHED);
    }
  }

  private async runCheckAsync(check: ICheck): Promise<void> {
    await this.writeLogAsync(Test.BLANK_LINE);
    await this.writeLogAsync(check.title);
    await this.failures.runCheckAsync(check, process.stdout);
  }

  // The Node.js tests, of code that loads in no browser: every one in a whole run and in a shard's first part, and those the filters
  // match in a filtered run.
  private async runNodeTestsAsync(filters: readonly string[], shard: TestShard | null): Promise<number> {
    const files = (await fs.readdir(Test.NODE_TESTS_FOLDER)).filter(t => t.endsWith(Test.NODE_TEST_FILE)).sort().map(t => `${Test.NODE_TESTS_FOLDER}/${t}`);
    const selected = filters.length === 0
      ? Object.isNull(shard) || shard.part === 1 ? files : []
      : files.filter(t => filters.some(u => `${Test.KIT_FOLDER}/${t}`.includes(u)));
    if (selected.length === 0)
      return 0;
    await this.writeLogAsync(Test.BLANK_LINE);
    await this.writeLogAsync(Test.NODE_TESTS_TITLE);
    await fs.mkdir(path.dirname(Test.NODE_FAILURES_FILE), { recursive: true });
    await this.writeFileAsync(Test.NODE_FAILURES_FILE, String.empty);
    await this.runCommandAsync(process.execPath, [...Test.NODE_TEST_OPTIONS, ...filters.length === 0 ? Test.NODE_COVERAGE_OPTIONS : [], ...selected], Test.WORKSPACE_FOLDER);
    return selected.length;
  }

  private async runAngularTestsAsync(filters: readonly string[], shard: TestShard | null): Promise<number> {
    await this.times.clearAsync();
    const specs = await this.report.listSpecFilesAsync();
    const matched = filters.length === 0 ? specs : specs.filter(t => filters.some(u => `${Test.KIT_FOLDER}/${t}`.includes(u)));
    const selected = Object.isNull(shard) ? matched : await shard.selectAsync(matched, await SpecTimes.readAsync(Test.WORKSPACE_FOLDER, `${process.platform}-${process.arch}`));
    if (selected.length === 0)
      return 0;

    const unlisted = Test.ISOLATED_SPECS.filter(t => !specs.includes(t));
    if (unlisted.length > 0)
      await this.reportAsync(Test.ANGULAR_TESTS_TITLE, Test.isolatedSpecsMissing(unlisted));
    const isolated = selected.filter(t => Test.ISOLATED_SPECS.includes(t));
    const shared = selected.filter(t => !isolated.includes(t));
    const traced: string[] = [];
    for (const spec of shared)
      if ((await this.readFileAsync(path.resolve(Test.WORKSPACE_FOLDER, spec))).includes(Test.TRACED_MARK))
        traced.push(spec);
    const isWhole = filters.length === 0 && Object.isNull(shard);
    const keepsCoverage = filters.length === 0;
    const options = keepsCoverage ? Test.ANGULAR_PART_OPTIONS : Test.ANGULAR_SELECTION_OPTIONS;
    const parts = await new TemporaryFolder().createAsync(process.platform, Test.PARTS_PREFIX);
    try {
      await fs.rm(Test.DEPENDENCY_CACHE, { recursive: true, force: true });
      const runs: ReadonlyMap<string, boolean>[] = [];
      if (shared.length > 0) {
        const excluded = isWhole ? Test.ISOLATED_SPECS.flatMap(t => [Test.ANGULAR_EXCLUDE_OPTION, t]) : [];
        runs.push(await this.runAngularPartAsync(shared, isWhole ? [] : shared, [...options, ...excluded], Test.UNTRACED_FILTER,
          keepsCoverage ? path.join(parts, Test.UNTRACED_PART) : null));
      }
      if (traced.length > 0)
        runs.push(await this.runAngularPartAsync(traced, traced, options, Test.TRACED_SUITE, keepsCoverage ? path.join(parts, Test.TRACED_PART) : null));
      if (isolated.length > 0)
        runs.push(await this.runAngularPartAsync(isolated, isolated, [...options, Test.ANGULAR_ISOLATE_OPTION], Test.UNTRACED_FILTER,
          keepsCoverage ? path.join(parts, Test.ISOLATED_PART) : null));
      for (const finding of AngularTestReport.checkRanOnce(runs))
        await this.reportAsync(Test.ANGULAR_TESTS_TITLE, finding);
      if (keepsCoverage) {
        await new CoverageMerge(Test.ROOT, Test.KIT_FOLDER).mergeAsync(parts, runs.length, this.coverage.path);
        if (Object.isNull(shard))
          for (const line of await this.coverage.listUnhitAsync())
            await this.reportAsync(Test.COVERAGE_TITLE, line);
      }
    }
    finally {
      await new TemporaryFolder().removeAsync(parts);
    }
    return selected.length;
  }

  private async runAngularPartAsync(specs: readonly string[], included: readonly string[], options: readonly string[], filter: string, coverageFolder: string | null): Promise<ReadonlyMap<string, boolean>> {
    const report = path.resolve(Test.ANGULAR_REPORT_FILE);
    await fs.rm(report, { force: true });
    await fs.rm(this.coverage.path, { force: true });
    const selection = [...options, `${Test.ANGULAR_FILTER_OPTION}=${filter}`, ...included.flatMap(t => [Test.ANGULAR_INCLUDE_OPTION, t])];
    await this.writeLogAsync(Test.BLANK_LINE);
    // Vitest's browser debug lines, a few per session once the per-command ones are left out, show how far each browser session got, so a
    // part whose sessions don't connect names the stage each one reached and what its orchestrator did.
    const stages = new BrowserSessionStages();
    const exitCode = await stages.runAsync(Test.PART_RUNNER, process.execPath, [Test.ANGULAR_CLI_PATH, ...Test.ANGULAR_TEST_ARGUMENTS, report, ...selection],
      path.resolve(Test.WORKSPACE_FOLDER));
    for (const line of stages.report())
      await this.writeLogAsync(line);
    if (exitCode !== 0)
      this.failures.add(Test.ANGULAR_TESTS_TITLE, Test.partFailed(filter, exitCode), ...await this.report.listFailedAsync(report));
    else
      await this.times.keepAsync(report);

    for (const finding of await this.report.checkAsync(report, specs))
      await this.reportAsync(Test.ANGULAR_TESTS_TITLE, finding);
    if (!Object.isNull(coverageFolder)) {
      await fs.mkdir(coverageFolder, { recursive: true });
      await fs.copyFile(this.coverage.path, path.join(coverageFolder, Test.COVERAGE_PART_FILE)).catch((error: unknown) => {
        throw new CommandFailedException(Test.coverageMissing(filter, this.coverage.path), { cause: error });
      });
    }
    return await this.report.listRanAsync(report);
  }

  private async runCommandAsync(command: string, arguments_: readonly string[], workingDirectory: string): Promise<void> {
    try {
      await this.executeProcessAsync(command, arguments_, workingDirectory);
    }
    catch (error) {
      if (!(error instanceof CommandFailedException))
        throw error;
      const failed = (await this.readFileAsync(Test.NODE_FAILURES_FILE)).trimEnd();
      this.failures.add(Test.NODE_TESTS_TITLE, error.message, ...String.isNullOrEmpty(failed) ? [] : [failed]);
    }
  }

  private async reportAsync(name: string, finding: string): Promise<void> {
    await this.writeLogAsync(finding);
    this.failures.add(name, finding);
  }

  private static partFailed(filter: string, exitCode: number | null): string {
    return `The run of the tests named by ${filter} ended with exit code ${exitCode}.`;
  }

  private static unknownOption(option: string): string {
    return `Unknown option "${option}"; npm run test takes only filters and one --shard=<part>/<parts>, with 2 to 8 parts.`;
  }

  private static coverageMissing(filter: string, file: string): string {
    return `The kit's run of the tests named by ${filter} wrote no coverage at ${file}.`;
  }

  private static isolatedSpecsMissing(files: readonly string[]): string {
    return `IsolatedSpecs names spec files the kit doesn't have, so they would run nowhere: ${files.join(", ")}.`;
  }

  private static partRun(part: number, parts: number, specs: number): string {
    return `Part ${part} of ${parts} ran ${specs} of the kit's spec files and kept their coverage, which npm run test:merge gates with the other parts'; the checks before the specs run in part 1 alone.`;
  }
}

const test = new Test();
await test.runAsEntryPointAsync();
