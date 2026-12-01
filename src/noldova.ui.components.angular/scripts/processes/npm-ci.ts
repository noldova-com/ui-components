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

// Runs npm ci again after a read that stalled or a download that was reset, which npm doesn't retry once a response has started.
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

  public static run(npm: string, commandArguments: readonly string[], root: string, report: (text: string) => void,
    wait: (milliseconds: number) => void = NpmCi.sleep, now: () => number = Date.now): number {
    const start = now();
    let last = NpmCi.attempt(npm, commandArguments, root);
    for (const pause of NpmCi.RETRY_PAUSES) {
      if (last.status === NpmCi.SUCCESS_EXIT_CODE || !NpmCi.isStalledRead(last.log))
        return last.status;
      if (now() - start + pause > NpmCi.RETRY_LIMIT) {
        report(NpmCi.outOfTime());
        return last.status;
      }
      report(NpmCi.dropped(last.log.split(/\r?\n/).filter(t => NpmCi.REQUEST_PATTERN.test(t)).slice(-NpmCi.REQUEST_LINES), pause));
      wait(pause);
      last = NpmCi.attempt(npm, commandArguments, root);
    }
    return last.status;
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

  public static outOfTime(): string {
    return `npm ci stopped on a read that stalled, and another run would start more than ${NpmCi.RETRY_LIMIT / 60000} minutes after the first, so the install fails.${NpmCi.LINE_END}`;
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
