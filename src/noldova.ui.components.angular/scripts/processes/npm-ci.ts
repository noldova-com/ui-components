/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { spawnSync } from "node:child_process";
import { randomInt } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { NpmCiAttempt } from "./npm-ci-attempt.ts";

// Runs npm ci again after a read that stalled or a download that was reset, which npm doesn't retry once a response has started, and fails an install
// that passed without an optional package this machine needs.
export class NpmCi {
  public static readonly RETRY_PAUSES: readonly number[] = [5000, 30000, 60000];
  public static readonly RETRY_LIMIT: number = 600000;

  private static readonly SUCCESS_EXIT_CODE: number = 0;
  private static readonly FAILED_EXIT_CODE: number = 1;
  private static readonly STDIO: "inherit" = "inherit";
  private static readonly LINE_END: string = "\n";
  private static readonly LOGS_PREFIX: string = "npm-ci-logs-";
  private static readonly LOGS_MODE: number = 0o700;
  private static readonly LOGS_NAME_LENGTH: number = 6;
  private static readonly LOGS_NAME_CHARACTERS: string = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  private static readonly LOGS_DENIED_CODE: string = "EPERM";
  private static readonly ERROR_CODE_FIELD: "code" = "code";
  private static readonly LOGS_VARIABLE: string = "npm_config_logs_dir";
  private static readonly ERROR_CODE_PATTERN: RegExp = /^\d+ error code (ETIMEDOUT|ECONNRESET)\r?$/m;
  private static readonly READ_PATTERN: RegExp = /^\d+ error (syscall read|network aborted)\r?$/m;
  private static readonly REQUEST_PATTERN: RegExp = /^\d+ http fetch /;
  private static readonly REQUEST_LINES: number = 5;
  private static readonly LEFT_OUT_PATTERN: RegExp = /^\d+ verbose reify failed optional dependency /;
  private static readonly CUT_FETCH_PATTERN: RegExp = /^\d+ http fetch \S+ (200|5\d\d) (?!.*\(cache hit\))/;
  private static readonly NODE_MODULES: string = "node_modules";

  public static run(npm: string, commandArguments: readonly string[], root: string, report: (text: string) => void,
    wait: (milliseconds: number) => void = NpmCi.sleep, now: () => number = Date.now): number {
    const start = now();
    let last = NpmCi.attempt(npm, commandArguments, root);
    for (const pause of NpmCi.RETRY_PAUSES) {
      if (!NpmCi.isCutDownload(last))
        return NpmCi.settle(last, report);
      if (now() - start + pause > NpmCi.RETRY_LIMIT) {
        report(last.status === NpmCi.SUCCESS_EXIT_CODE ? NpmCi.leftOutOfTime() : NpmCi.outOfTime());
        return NpmCi.settle(last, report);
      }
      report(last.status === NpmCi.SUCCESS_EXIT_CODE
        ? NpmCi.leftOutAgain(NpmCi.leftOutLines(last.log), pause)
        : NpmCi.dropped(last.log.split(/\r?\n/).filter(t => NpmCi.REQUEST_PATTERN.test(t)).slice(-NpmCi.REQUEST_LINES), pause));
      wait(pause);
      last = NpmCi.attempt(npm, commandArguments, root);
    }
    return NpmCi.settle(last, report);
  }

  // npm drops an optional package whose download or unpacking fails and logs only its path, not the error; it never tries one whose os or cpu don't fit the
  // machine, so each package named is one this machine needs.
  public static leftOutPackages(log: string): readonly string[] {
    return log.split(/\r?\n/).filter(t => NpmCi.LEFT_OUT_PATTERN.test(t))
      .map(t => t.slice(t.lastIndexOf(NpmCi.NODE_MODULES) + NpmCi.NODE_MODULES.length + 1).replaceAll(path.win32.sep, path.posix.sep));
  }

  // The lines npm logged for the packages it left out: each one's "failed optional dependency" and the fetches of its tarball.
  public static leftOutLines(log: string): readonly string[] {
    const tarballs = NpmCi.leftOutPackages(log).map(t => `/${t}/-/`);
    return log.split(/\r?\n/).filter(t => NpmCi.LEFT_OUT_PATTERN.test(t) || (NpmCi.REQUEST_PATTERN.test(t) && tarballs.some(u => t.includes(u))));
  }

  public static leftOutAgain(lines: readonly string[], pause: number): string {
    return `npm ci left out optional packages this machine needs after their downloads failed with a response begun or a server error, which npm doesn't retry, so it runs again in ${pause / 1000} seconds. Its lines for them:${NpmCi.LINE_END}${lines.join(NpmCi.LINE_END)}${NpmCi.LINE_END}`;
  }

  public static leftOut(lines: readonly string[]): string {
    return `npm ci left out optional packages this machine needs, so the install fails. Its lines for them:${NpmCi.LINE_END}${lines.join(NpmCi.LINE_END)}${NpmCi.LINE_END}`;
  }

  public static createLogsFolder(parent: string = tmpdir(), create: typeof mkdirSync = mkdirSync): string {
    const name = Array.from({ length: NpmCi.LOGS_NAME_LENGTH }, () => NpmCi.LOGS_NAME_CHARACTERS.charAt(randomInt(NpmCi.LOGS_NAME_CHARACTERS.length))).join("");
    const folder = path.join(parent, `${NpmCi.LOGS_PREFIX}${name}`);
    try {
      create(folder, { mode: NpmCi.LOGS_MODE });
    }
    catch (error) {
      const code: unknown = error instanceof Error && NpmCi.ERROR_CODE_FIELD in error ? error[NpmCi.ERROR_CODE_FIELD] : undefined;
      if (code !== NpmCi.LOGS_DENIED_CODE || !statSync(folder, { throwIfNoEntry: false })?.isDirectory())
        throw error;
    }
    return folder;
  }

  public static isStalledRead(log: string): boolean {
    return NpmCi.ERROR_CODE_PATTERN.test(log) && NpmCi.READ_PATTERN.test(log);
  }

  public static dropped(requests: readonly string[], pause: number): string {
    return `npm ci stopped on a read that stalled or a connection that was reset, which npm doesn't retry, so it runs again in ${pause / 1000} seconds. Its last requests:${NpmCi.LINE_END}${requests.join(NpmCi.LINE_END)}${NpmCi.LINE_END}`;
  }

  public static leftOutOfTime(): string {
    return `npm ci left out optional packages this machine needs again, and another run would start more than ${NpmCi.RETRY_LIMIT / 60000} minutes after the first, so the install fails.${NpmCi.LINE_END}`;
  }

  public static outOfTime(): string {
    return `npm ci stopped on a read that stalled, and another run would start more than ${NpmCi.RETRY_LIMIT / 60000} minutes after the first, so the install fails.${NpmCi.LINE_END}`;
  }

  // A run to try again: npm ci failed on a stalled or reset read, or passed but left out optional packages whose every tarball fetch got a response,
  // so the download broke after the response began, or a server error.
  private static isCutDownload(attempt: NpmCiAttempt): boolean {
    if (attempt.status !== NpmCi.SUCCESS_EXIT_CODE)
      return NpmCi.isStalledRead(attempt.log);
    const fetches = attempt.log.split(/\r?\n/).filter(t => NpmCi.CUT_FETCH_PATTERN.test(t));
    const packages = NpmCi.leftOutPackages(attempt.log);
    return packages.length > 0 && packages.every(t => fetches.some(u => u.includes(`/${t}/-/`)));
  }

  private static settle(attempt: NpmCiAttempt, report: (text: string) => void): number {
    if (attempt.status !== NpmCi.SUCCESS_EXIT_CODE || NpmCi.leftOutPackages(attempt.log).length === 0)
      return attempt.status;
    report(NpmCi.leftOut(NpmCi.leftOutLines(attempt.log)));
    return NpmCi.FAILED_EXIT_CODE;
  }

  private static sleep(milliseconds: number): void {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, milliseconds);
  }

  private static attempt(npm: string, commandArguments: readonly string[], root: string): NpmCiAttempt {
    const logs = NpmCi.createLogsFolder();
    const status = spawnSync(process.execPath, [npm, ...commandArguments], { cwd: root, stdio: NpmCi.STDIO,
      env: { ...process.env, [NpmCi.LOGS_VARIABLE]: logs } }).status ?? NpmCi.FAILED_EXIT_CODE;
    return new NpmCiAttempt(status, readdirSync(logs).sort().map(t => readFileSync(path.join(logs, t), "utf8")).join(NpmCi.LINE_END));
  }
}
