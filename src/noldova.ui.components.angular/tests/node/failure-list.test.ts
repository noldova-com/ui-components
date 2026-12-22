/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import { Writable } from "node:stream";
import { describe, it } from "node:test";

import type { ICheck } from "../../scripts/checks/interfaces/i-check.ts";
import { FailureList } from "../../scripts/failure-list.ts";

class WritingCheck implements ICheck {
  private readonly lines: readonly string[];
  private readonly isPassed: boolean;

  public readonly title: string;

  public constructor(title: string, lines: readonly string[], isPassed: boolean) {
    this.title = title;
    this.lines = lines;
    this.isPassed = isPassed;
  }

  public async runAsync(output: Writable): Promise<boolean> {
    for (const line of this.lines)
      output.write(`${line}\n`);
    return this.isPassed;
  }
}

class Log {
  private text: string = "";

  public readonly output: Writable = new Writable({
    write: (chunk: Buffer, _encoding, done) => {
      this.text += chunk.toString();
      done();
    }
  });

  public get lines(): readonly string[] {
    return this.text.trimEnd().split("\n");
  }
}

describe("FailureList", () => {
  it("closes a run whose checks all passed with nothing, and leaves each check's lines where it ran", async () => {
    const failures = new FailureList();
    const log = new Log();

    await failures.runCheckAsync(new WritingCheck("Kit copies", ["Read 3 copies."], true), log.output);

    assert.equal(failures.isEmpty, true);
    assert.deepEqual(failures.report(), []);
    assert.deepEqual(log.lines, ["Read 3 copies."]);
  });

  it("names each failed check with what it wrote, and no check that passed", async () => {
    const failures = new FailureList();
    const log = new Log();

    await failures.runCheckAsync(new WritingCheck("Kit bundles", ["Its start holds the kit's strings.", "Built 9 apps."], false), log.output);
    await failures.runCheckAsync(new WritingCheck("Kit copies", ["Read 3 copies."], true), log.output);

    assert.equal(failures.isEmpty, false);
    assert.deepEqual(failures.report(), ["", "The run failed. What failed, with what it wrote:", "Kit bundles", "  Its start holds the kit's strings.",
      "  Built 9 apps."]);
    assert.deepEqual(log.lines, ["Its start holds the kit's strings.", "Built 9 apps.", "Read 3 copies."]);
  });

  it("names a part once, with every finding added to it", () => {
    const failures = new FailureList();

    failures.add("The Angular tests", "a.spec.ts › fails");
    failures.add("The Node.js tests", "One failed.");
    failures.add("The Angular tests", "b.spec.ts › fails");

    assert.deepEqual(failures.report().slice(2), ["The Angular tests", "  a.spec.ts › fails", "  b.spec.ts › fails", "The Node.js tests", "  One failed."]);
  });
});
