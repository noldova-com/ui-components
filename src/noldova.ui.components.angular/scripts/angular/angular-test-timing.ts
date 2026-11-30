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
import { TestTimingCheck } from "@noldova/context.testing";

import CommandFailedException from "../command-failed.exception.ts";
import { AngularTestTimingResult } from "./angular-test-timing-result.ts";
import { JsonFields } from "./json-fields.ts";

// Judges spec files by the times their tests took in the reports npm test kept, as the testing standard asks of component specs: a file fails
// when the median of its tests' times exceeds 100 ms times the limit factor, which CI sets to 2 through NOLDOVA_TIMING_LIMIT_FACTOR, so a busy
// runner doesn't fail a file within it. A test found in more than one report takes its median. Each test over 1 second is printed, since
// README lists each one with its time and cause.
export class AngularTestTiming {
  public static readonly LIMIT_FACTOR_VARIABLE: string = "NOLDOVA_TIMING_LIMIT_FACTOR";
  private static readonly SPEC_MEDIAN_BUDGET_MILLISECONDS: number = 100;
  private static readonly DEFAULT_LIMIT_FACTOR: number = 1;
  private static readonly SLOW_TEST_MILLISECONDS: number = 1_000;
  private static readonly TEXT_ENCODING: BufferEncoding = "utf8";
  private static readonly MISSING_CODE: string = "ENOENT";
  private static readonly IDENTITY_SEPARATOR: string = " › ";
  private static readonly PASSED: string = "passed";
  private static readonly FILES_FIELD: string = "testResults";
  private static readonly FILE_NAME_FIELD: string = "name";
  private static readonly TESTS_FIELD: string = "assertionResults";
  private static readonly ANCESTORS_FIELD: string = "ancestorTitles";
  private static readonly TITLE_FIELD: string = "title";
  private static readonly STATUS_FIELD: string = "status";
  private static readonly DURATION_FIELD: string = "duration";

  private readonly folder: string;
  private readonly factor: number;
  private readonly accepted: ReadonlyMap<string, number>;
  private readonly times: Map<string, Map<string, number[]>> = new Map<string, Map<string, number[]>>();

  // A file the accepted times name is held to its accepted median test rather than the 100 ms budget.
  public constructor(folder: string, factor: number, accepted: ReadonlyMap<string, number> = new Map<string, number>()) {
    this.folder = folder;
    this.factor = factor;
    this.accepted = accepted;
  }

  // The limit factor NOLDOVA_TIMING_LIMIT_FACTOR gives, 1 when it is unset; a value that isn't a number of 1 or more fails.
  public static limitFactor(value: string | undefined): number {
    if (Object.isUndefined(value))
      return AngularTestTiming.DEFAULT_LIMIT_FACTOR;
    const factor = Number(value);
    if (value.trim() === String.empty || !Number.isFinite(factor) || factor < AngularTestTiming.DEFAULT_LIMIT_FACTOR)
      throw new CommandFailedException(`${AngularTestTiming.LIMIT_FACTOR_VARIABLE} is "${value}", not a number of 1 or more.`);
    return factor;
  }

  public async readAsync(report: string): Promise<void> {
    const files = JsonFields.parse(await AngularTestTiming.readReportAsync(report), report).objects(AngularTestTiming.FILES_FIELD);
    for (const file of files) {
      const name = path.relative(this.folder, file.text(AngularTestTiming.FILE_NAME_FIELD)).split(path.sep).join(path.posix.sep);
      const tests = this.times.get(name) ?? new Map<string, number[]>();
      for (const test of file.objects(AngularTestTiming.TESTS_FIELD)) {
        if (test.text(AngularTestTiming.STATUS_FIELD) !== AngularTestTiming.PASSED)
          continue;
        const identity = [...test.texts(AngularTestTiming.ANCESTORS_FIELD), test.text(AngularTestTiming.TITLE_FIELD)].join(AngularTestTiming.IDENTITY_SEPARATOR);
        tests.set(identity, [...tests.get(identity) ?? [], test.number(AngularTestTiming.DURATION_FIELD)]);
      }
      this.times.set(name, tests);
    }
  }

  public judge(): AngularTestTimingResult {
    const lines: string[] = [];
    let over = 0;
    for (const [file, tests] of [...this.times].sort(([left], [right]) => left.localeCompare(right))) {
      const median = TestTimingCheck.median([...tests.values()].map(t => TestTimingCheck.median(t) ?? 0)) ?? 0;
      const budget = this.accepted.get(file);
      const isOver = median > (budget ?? AngularTestTiming.SPEC_MEDIAN_BUDGET_MILLISECONDS) * this.factor;
      over += Number(isOver);
      if (isOver)
        lines.push(this.formatOver(file, median, tests.size, budget));
      for (const [test, times] of tests) {
        const time = TestTimingCheck.median(times) ?? 0;
        if (time > AngularTestTiming.SLOW_TEST_MILLISECONDS)
          lines.push(AngularTestTiming.formatSlowTest(file, test, time));
      }
    }
    lines.push(this.formatSummary(this.times.size, over));
    return new AngularTestTimingResult(lines, over);
  }

  private static async readReportAsync(report: string): Promise<string> {
    try {
      return await fs.readFile(report, AngularTestTiming.TEXT_ENCODING);
    }
    catch (error) {
      if (!(error instanceof Error) || !("code" in error) || error.code !== AngularTestTiming.MISSING_CODE)
        throw error;
      throw new CommandFailedException(`${report} is missing: the test run wrote no JSON report there.`, { cause: error });
    }
  }

  private formatOver(file: string, median: number, tests: number, budget: number | undefined): string {
    const limit = Object.isUndefined(budget) ? `the ${AngularTestTiming.SPEC_MEDIAN_BUDGET_MILLISECONDS} ms a component spec file's median test may take`
      : `the ${budget} ms the README's accepted times give it`;
    return `Over: ${file}, median test ${median.toFixed(1)} ms over ${tests} tests, over ${this.factor} times ${limit}.`;
  }

  private static formatSlowTest(file: string, test: string, time: number): string {
    return `  Over 1 second: ${file} › ${test}, ${Math.round(time)} ms; README lists each such test with its time and cause.`;
  }

  private formatSummary(files: number, over: number): string {
    return `Timed ${files} spec files: ${over} over ${this.factor} times the ${AngularTestTiming.SPEC_MEDIAN_BUDGET_MILLISECONDS} ms median test.`;
  }
}
