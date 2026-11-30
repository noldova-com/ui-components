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

import { AcceptedTimes } from "./accepted-times.ts";
import CommandFailedException from "../command-failed.exception.ts";
import Config from "../config.ts";
import { TemporaryFolder } from "../processes/temporary-folder.ts";
import Script from "../script.ts";
import { AngularTestTiming } from "./angular-test-timing.ts";
import type { AngularTestTimingResult } from "./angular-test-timing-result.ts";
import { TestTimes } from "./test-times.ts";
import { TimedTest } from "./timed-test.ts";
import { TimingCase } from "./timing-case.ts";

// The timing check, for the kit's and the docs site's specs alike: it checks itself on small reports, then judges the times npm test just
// recorded, in the reports it kept, with the limit factor NOLDOVA_TIMING_LIMIT_FACTOR gives, rather than running the specs again.
export abstract class AngularTimingScript extends Script {
  private static readonly BUILD_FOLDER: string = path.join(path.resolve(Config.ROOT), "_build");
  private static readonly WORKSPACE_FOLDER: string = ".";
  private static readonly TEMPORARY_PREFIX: string = "test-timing-";
  private static readonly ENCODING: BufferEncoding = "utf8";
  private static readonly SUITE: string = "Suite";
  private static readonly PASSED: string = "passed";
  private static readonly FAILED: string = "failed";
  private static readonly SELF_CHECK: string = "The timing check checks itself on small reports in a temporary folder:";
  private static readonly SELF_CHECK_FAILED: string = "The timing check failed its own check, so it times nothing.";
  private static readonly FACTOR_CASE: string = `the limit factor is 1 when ${AngularTestTiming.LIMIT_FACTOR_VARIABLE} is unset and its value when it is a number of 1 or more, `
    + "and a value that isn't fails";
  private static readonly README: string = "README.md";
  private static readonly CRLF: string = "\r\n";
  private static readonly ACCEPTED_CASE: string = "the accepted times hold each file in the README's table to its time, from the repository's root to the workspace's "
    + "folder, and stop at the next heading";
  private static readonly NAMES_REFUSED: string = "The timing check judges the times npm test kept and takes no spec file names; "
    + "to time some spec files, run npm test -- <names> first, then npm run test:timing.";

  private readonly project: string;
  private readonly owner: string;

  protected constructor(project: string, owner: string) {
    super();
    this.project = project;
    this.owner = owner;
  }

  protected async runTimingAsync(names: readonly string[]): Promise<void> {
    if (names.length > 0) {
      await this.writeLogAsync(AngularTimingScript.NAMES_REFUSED);
      process.exitCode = 1;
      return;
    }
    await this.writeLogAsync(AngularTimingScript.SELF_CHECK);
    let isSelfChecked = true;
    for (const check of AngularTimingScript.cases()) {
      const holds = await AngularTimingScript.runCaseAsync(check);
      isSelfChecked &&= holds;
      await this.writeLogAsync(`${holds ? "Holds" : "Fails"}: ${check.expectation}.`);
    }
    const isFactorRead = AngularTimingScript.readsFactor();
    isSelfChecked &&= isFactorRead;
    await this.writeLogAsync(`${isFactorRead ? "Holds" : "Fails"}: ${AngularTimingScript.FACTOR_CASE}.`);
    const isAcceptedRead = AngularTimingScript.readsAccepted();
    isSelfChecked &&= isAcceptedRead;
    await this.writeLogAsync(`${isAcceptedRead ? "Holds" : "Fails"}: ${AngularTimingScript.ACCEPTED_CASE}.`);
    if (!isSelfChecked)
      throw new CommandFailedException(AngularTimingScript.SELF_CHECK_FAILED);

    const factor = AngularTestTiming.limitFactor(process.env[AngularTestTiming.LIMIT_FACTOR_VARIABLE]);
    const times = new TestTimes(AngularTimingScript.BUILD_FOLDER, this.project);
    const reports = await times.reportsAsync();
    if (reports.length === 0) {
      const skipped = await times.skippedAsync();
      if (Object.isNull(skipped))
        throw new CommandFailedException(`npm test kept no times of ${this.owner} specs in ${times.folder}; run npm test first, as the timing check judges the times it records.`);
      await this.writeLogAsync(`No times of ${this.owner} specs to judge, as npm test skipped them: ${skipped}`);
      return;
    }
    const readme = await fs.readFile(path.join(Config.ROOT, AngularTimingScript.README), AngularTimingScript.ENCODING);
    const timing = new AngularTestTiming(AngularTimingScript.WORKSPACE_FOLDER, factor, AcceptedTimes.parse(readme, Config.ROOT, AngularTimingScript.WORKSPACE_FOLDER));
    for (const report of reports)
      await timing.readAsync(report);
    const result = timing.judge();
    for (const line of result.lines)
      await this.writeLogAsync(line);
    if (result.over > 0)
      process.exitCode = 1;
  }

  private static readsFactor(): boolean {
    const refuses = (value: string): boolean => {
      try {
        AngularTestTiming.limitFactor(value);
        return false;
      }
      catch (error) {
        return error instanceof CommandFailedException;
      }
    };
    return AngularTestTiming.limitFactor(undefined) === 1 && AngularTestTiming.limitFactor("2") === 2 && AngularTestTiming.limitFactor("1.5") === 1.5
      && ["0.5", "0", "-2", "two", "", " ", "Infinity"].every(refuses);
  }

  private static readsAccepted(): boolean {
    const readme = [AcceptedTimes.HEADING, "", "| File | Median test | Why |", "|---|---|---|", "| `kit/tests/slow.spec.ts` | 1,250 ms | Its render, until #1. |",
      "| `docs/tests/page.spec.ts` | 300 ms | Its page. |", "", "### Next", "| `kit/tests/later.spec.ts` | 900 ms | Not accepted. |"].join(AngularTimingScript.CRLF);
    const accepted = AcceptedTimes.parse(readme, path.join("..", ".."), ".");
    return JSON.stringify([...accepted]) === JSON.stringify([["../../kit/tests/slow.spec.ts", 1_250], ["../../docs/tests/page.spec.ts", 300]])
      && AcceptedTimes.parse("# None", ".", ".").size === 0;
  }

  private static cases(): readonly TimingCase[] {
    const timed = (file: string, title: string, duration: number, status: string = AngularTimingScript.PASSED): TimedTest => new TimedTest(file, title, duration, status);
    const isOver = (result: AngularTestTimingResult | null, file: string): boolean => result?.lines.some(t => t.startsWith(`Over: ${file},`)) ?? false;
    return [
      new TimingCase(
        "a spec file whose median test is within 100 ms passes, unnamed",
        [[timed("within.spec.ts", "a", 50), timed("within.spec.ts", "b", 90), timed("within.spec.ts", "c", 400)]],
        (result, failure) => failure === "" && result?.over === 0 && !isOver(result, "within.spec.ts")
      ),
      new TimingCase(
        "with a limit factor of 2, a spec file whose median test is over twice 100 ms fails, named",
        [[timed("over.spec.ts", "a", 210), timed("over.spec.ts", "b", 210)], [timed("within.spec.ts", "a", 10)]],
        (result, failure) => failure === "" && result?.over === 1 && isOver(result, "over.spec.ts") && !isOver(result, "within.spec.ts")
      ),
      new TimingCase(
        "with a limit factor of 2, a spec file within twice 100 ms passes",
        [[timed("factor.spec.ts", "a", 190)]],
        (result, failure) => failure === "" && result?.over === 0
      ),
      new TimingCase(
        "with a limit factor of 1, a spec file whose median test is over 100 ms fails, named",
        [[timed("budget.spec.ts", "a", 130)]],
        (result, failure) => failure === "" && result?.over === 1 && isOver(result, "budget.spec.ts"),
        1
      ),
      new TimingCase(
        "a test found in more than one report takes its median, not its slowest time",
        [[timed("runs.spec.ts", "a", 90)], [timed("runs.spec.ts", "a", 900)], [timed("runs.spec.ts", "a", 95)]],
        (result, failure) => failure === "" && result?.over === 0
      ),
      new TimingCase(
        "a test over 1 second is listed with its time, though its file is within the budget",
        [[timed("listed.spec.ts", "fast", 10), timed("listed.spec.ts", "slow", 1500), timed("listed.spec.ts", "quick", 20)]],
        (result, failure) => failure === "" && result?.over === 0
          && result.lines.some(t => t.includes(`listed.spec.ts › ${AngularTimingScript.SUITE} › slow, 1500 ms`))
      ),
      new TimingCase(
        "a failed test's time is left out",
        [[timed("failed.spec.ts", "a", 10), timed("failed.spec.ts", "b", 5000, AngularTimingScript.FAILED)]],
        (result, failure) => failure === "" && result?.over === 0 && !result.lines.some(t => t.includes("failed.spec.ts ›"))
      ),
      new TimingCase(
        "a spec file missing from a report is judged on the reports that hold it",
        [[timed("missing.spec.ts", "a", 300)], [timed("other.spec.ts", "a", 10)]],
        (result, failure) => failure === "" && result?.over === 1 && isOver(result, "missing.spec.ts")
      ),
      new TimingCase(
        "with a limit factor of 2, an accepted spec file within twice its accepted time passes, and one over it fails, named",
        [[timed("accepted.spec.ts", "a", 590), timed("late.spec.ts", "a", 610)]],
        (result, failure) => failure === "" && result?.over === 1 && isOver(result, "late.spec.ts") && !isOver(result, "accepted.spec.ts"),
        TimingCase.CI_FACTOR,
        new Map([["accepted.spec.ts", 300], ["late.spec.ts", 300]])
      ),
      new TimingCase(
        "a report that is missing fails, naming it",
        [[timed("within.spec.ts", "a", 10)], null],
        (_, failure) => failure.includes("run-2.json is missing")
      )
    ];
  }

  private static async runCaseAsync(check: TimingCase): Promise<boolean> {
    const temporary = new TemporaryFolder();
    const folder = await temporary.createAsync(process.platform, AngularTimingScript.TEMPORARY_PREFIX);
    try {
      const timing = new AngularTestTiming(folder, check.factor, check.accepted);
      let failure = "";
      try {
        for (const [index, tests] of check.runs.entries()) {
          const report = path.join(folder, `run-${index + 1}.json`);
          if (!Object.isNull(tests))
            await fs.writeFile(report, AngularTimingScript.report(folder, tests), AngularTimingScript.ENCODING);
          await timing.readAsync(report);
        }
      }
      catch (error) {
        if (!(error instanceof CommandFailedException))
          throw error;
        failure = error.message;
      }
      return check.holds(failure === "" ? timing.judge() : null, failure);
    }
    finally {
      await temporary.removeAsync(folder);
    }
  }

  private static report(folder: string, tests: readonly TimedTest[]): string {
    const files = [...new Set(tests.map(t => t.file))];
    return JSON.stringify({
      testResults: files.map(file => ({
        name: path.join(folder, file),
        assertionResults: tests.filter(t => t.file === file)
          .map(t => ({ ancestorTitles: [AngularTimingScript.SUITE], title: t.title, status: t.status, duration: t.duration }))
      }))
    });
  }
}
