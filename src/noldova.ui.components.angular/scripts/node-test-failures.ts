/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import path from "node:path";
import { Transform, type TransformCallback } from "node:stream";
import type { TestEvent } from "node:test/reporters";

import "@noldova/context.core";

// A reporter of node --test that writes one line for each thing that failed: a test by its file, suites and name, a file that ended
// outside its tests by its path, and a missed coverage gate by Node's own words, with each function, branch and line no test reached.
export default class NodeTestFailures extends Transform {
  private static readonly IDENTITY_SEPARATOR: string = " › ";
  private static readonly LINE_BREAK: string = "\n";
  // A suite fails with its tests, which are named themselves.
  private static readonly SUBTESTS_FAILED: string = "subtestsFailed";
  private static readonly COVERAGE_GATE_MISSED: RegExp = /coverage does not meet threshold/;

  private readonly titles: string[] = [];
  private readonly missedGates: string[] = [];
  private readonly unreached: string[] = [];

  public constructor() {
    super({ writableObjectMode: true });
  }

  public override _transform(event: TestEvent, _encoding: BufferEncoding, done: TransformCallback): void {
    // Starts come in the order the tests are written, so the titles above a test are those last started at each level above it.
    if (event.type === "test:start")
      this.titles.splice(event.data.nesting, Infinity, event.data.name);
    if (event.type === "test:fail" && Object.isUndefined(event.data.todo) && !NodeTestFailures.isOfItsTests(event.data.details.error))
      this.writeLine(this.identityOf(event.data.name, event.data.file ?? event.data.name, event.data.nesting));
    if (event.type === "test:diagnostic" && NodeTestFailures.COVERAGE_GATE_MISSED.test(event.data.message))
      this.missedGates.push(event.data.message);
    if (event.type === "test:coverage")
      for (const file of event.data.summary.files) {
        const place = NodeTestFailures.placeOf(file.path);
        this.unreached.push(
          ...file.functions.filter(t => t.count === 0).map(t => `function ${t.name} at ${place}:${t.line}`),
          ...file.branches.filter(t => t.count === 0).map(t => `branch at ${place}:${t.line}`),
          ...file.lines.filter(t => t.count === 0).map(t => `line at ${place}:${t.line}`));
      }
    done();
  }

  public override _flush(done: TransformCallback): void {
    if (this.missedGates.length > 0)
      for (const line of [...this.missedGates, ...this.unreached])
        this.writeLine(line);
    done();
  }

  private writeLine(line: string): void {
    this.push(`${line}${NodeTestFailures.LINE_BREAK}`);
  }

  private identityOf(name: string, file: string, nesting: number): string {
    const titles = path.resolve(name) === path.resolve(file) ? [] : [...this.titles.slice(0, nesting), name];
    return [NodeTestFailures.placeOf(file), ...titles].join(NodeTestFailures.IDENTITY_SEPARATOR);
  }

  private static placeOf(file: string): string {
    return path.relative(process.cwd(), path.resolve(file)).split(path.sep).join(path.posix.sep);
  }

  private static isOfItsTests(error: Error): boolean {
    return "failureType" in error && error.failureType === NodeTestFailures.SUBTESTS_FAILED;
  }
}
