/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import fs from "node:fs/promises";
import path from "node:path";

// The test times npm test keeps for the timing check: each run of Angular's test builder's JSON report, in a folder of the project's own under
// _build/test-times, which each test run empties first, so the check judges only the run just made. A run that skips its tests, as the docs
// site's does in a job that leaves them to a job of their own, leaves a note of why there instead, so the check can tell that from a run that
// never happened.
export class TestTimes {
  private static readonly FOLDER: string = "test-times";
  private static readonly REPORT_PREFIX: string = "part-";
  private static readonly REPORT_EXTENSION: string = ".json";
  private static readonly SKIPPED_NOTE: string = "skipped.txt";
  private static readonly ENCODING: BufferEncoding = "utf8";
  private static readonly MISSING_CODE: string = "ENOENT";

  public readonly folder: string;
  private kept: number = 0;

  public constructor(buildFolder: string, project: string) {
    this.folder = path.join(buildFolder, TestTimes.FOLDER, project);
  }

  public async clearAsync(): Promise<void> {
    await fs.rm(this.folder, { recursive: true, force: true });
    await fs.mkdir(this.folder, { recursive: true });
    this.kept = 0;
  }

  public async keepAsync(report: string): Promise<void> {
    this.kept++;
    await fs.copyFile(report, path.join(this.folder, `${TestTimes.REPORT_PREFIX}${this.kept}${TestTimes.REPORT_EXTENSION}`));
  }

  public async noteSkippedAsync(why: string): Promise<void> {
    await fs.writeFile(path.join(this.folder, TestTimes.SKIPPED_NOTE), why, TestTimes.ENCODING);
  }

  // The kept reports, in the order they were kept, or none when no run kept any.
  public async reportsAsync(): Promise<readonly string[]> {
    const names = await fs.readdir(this.folder).catch((error: unknown) => TestTimes.whenMissing(error, []));
    return names.filter(t => t.startsWith(TestTimes.REPORT_PREFIX) && t.endsWith(TestTimes.REPORT_EXTENSION))
      .map(t => [t, Number(t.slice(TestTimes.REPORT_PREFIX.length, -TestTimes.REPORT_EXTENSION.length))] as const)
      .sort(([, left], [, right]) => left - right)
      .map(([t]) => path.join(this.folder, t));
  }

  // Why the run kept no times, when it skipped its tests; null otherwise.
  public async skippedAsync(): Promise<string | null> {
    return await fs.readFile(path.join(this.folder, TestTimes.SKIPPED_NOTE), TestTimes.ENCODING).catch((error: unknown) => TestTimes.whenMissing(error, null));
  }

  private static whenMissing<T>(error: unknown, value: T): T {
    if (!(error instanceof Error) || !("code" in error) || error.code !== TestTimes.MISSING_CODE)
      throw error;
    return value;
  }
}
