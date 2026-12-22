/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Writable } from "node:stream";

import "@noldova/context.core";

import type { ICheck } from "./checks/interfaces/i-check.ts";

// What failed in a run whose checks and tests each go on past the others' failures, for the lines that close its log: a finding stands
// where its check ran, thousands of lines above the end.
export class FailureList {
  private static readonly LINE_BREAK: string = "\n";
  private static readonly TITLE: string = "The run failed. What failed, with what it wrote:";
  private static readonly INDENT: string = "  ";

  private readonly failures: Map<string, readonly string[]> = new Map();

  public get isEmpty(): boolean {
    return this.failures.size === 0;
  }

  public add(name: string, ...findings: readonly string[]): void {
    this.failures.set(name, [...this.failures.get(name) ?? [], ...findings.flatMap(t => t.split(FailureList.LINE_BREAK))]);
  }

  public async runCheckAsync(check: ICheck, output: Writable): Promise<void> {
    let written = String.empty;
    const copied = new Writable({
      write: (chunk: Buffer, _encoding, done) => {
        written += chunk.toString();
        output.write(chunk);
        done();
      }
    });
    if (!await check.runAsync(copied))
      this.add(check.title, written.trimEnd());
  }

  public report(): readonly string[] {
    return this.isEmpty ? [] : [String.empty, FailureList.TITLE,
      ...[...this.failures].flatMap(([name, findings]) => [name, ...findings.map(t => `${FailureList.INDENT}${t}`)])];
  }
}
