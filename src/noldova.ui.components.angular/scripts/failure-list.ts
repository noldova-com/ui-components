/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import { Writable } from "node:stream";

import type { ICheck } from "./checks/interfaces/i-check.ts";

// What failed in a run whose checks and tests each go on past the others' failures, for the lines that close its log: a finding stands
// where its check ran, thousands of lines above the end.
export class FailureList {
  private static readonly BLANK_LINE: string = "";
  private static readonly TITLE: string = "The run failed. What failed, with what it wrote:";
  private static readonly INDENT: string = "  ";

  private readonly failures: Map<string, readonly string[]> = new Map();

  public get isEmpty(): boolean {
    return this.failures.size === 0;
  }

  public add(name: string, ...findings: readonly string[]): void {
    this.failures.set(name, [...this.failures.get(name) ?? [], ...findings]);
  }

  public async runCheckAsync(check: ICheck, output: Writable): Promise<void> {
    let written = "";
    const copied = new Writable({
      write: (chunk: Buffer, _encoding, done) => {
        written += chunk.toString();
        output.write(chunk);
        done();
      }
    });
    if (!await check.runAsync(copied))
      this.add(check.title, ...written.trimEnd().split("\n"));
  }

  public report(): readonly string[] {
    return this.isEmpty ? [] : [FailureList.BLANK_LINE, FailureList.TITLE,
      ...[...this.failures].flatMap(([name, findings]) => [name, ...findings.map(t => `${FailureList.INDENT}${t}`)])];
  }
}
