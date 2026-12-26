/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import { AngularTestReport } from "../../scripts/angular/angular-test-report.ts";
import { JsonFields } from "../../scripts/angular/json-fields.ts";
import { SpecLogTimes } from "../../scripts/angular/spec-log-times.ts";
import { SpecTimes } from "../../scripts/angular/spec-times.ts";
import { TestShard } from "../../scripts/test-shard.ts";

const KIT = path.resolve(import.meta.dirname, "..", "..");
const TARGET = "linux-x64";
const SHORT_BYTES = 50_000;

// A folder with a times file and spec files of a size each, removed when it goes out of scope.
class SpecFolder implements AsyncDisposable {
  public readonly path: string;

  private constructor(folder: string) {
    this.path = folder;
  }

  public static async createAsync(times: string, sizes: Readonly<Record<string, number>>): Promise<SpecFolder> {
    const folder = await mkdtemp(path.join(tmpdir(), "kit-spec-times-"));
    await mkdir(path.dirname(path.join(folder, SpecTimes.FILE)), { recursive: true });
    await writeFile(path.join(folder, SpecTimes.FILE), times);
    for (const [name, size] of Object.entries(sizes))
      await writeFile(path.join(folder, name), "x".repeat(size));
    return new SpecFolder(folder);
  }

  public async [Symbol.asyncDispose](): Promise<void> {
    await rm(this.path, { recursive: true, force: true });
  }
}

const partsOfAsync = async (parts: number, specs: readonly string[], times: SpecTimes): Promise<readonly (readonly string[])[]> => {
  const chosen: (readonly string[])[] = [];
  for (let part = 1; part <= parts; part++)
    chosen.push(await new TestShard(part, parts).selectAsync(specs, times));
  return chosen;
};

describe("TestShard", () => {
  it("reads a part and the parts, from 2 to 8, and nothing else", () => {
    const read = ["--shard=1/2", "--shard=8/8", "--shard=3/2", "--shard=1/1", "--shard=0/2", "--shard=1/9", "--shard=1", "shard"].map(t => TestShard.parse(t));

    assert.deepEqual(read.map(t => Object.isNull(t) ? null : [t.part, t.parts]), [[1, 2], [8, 8], null, null, null, null, null, null]);
  });

  it("gives each file, longest first, to the part with the least time, which the first starts with its own work, a file with no time counting by its size", async () => {
    const times = { [SpecTimes.FIRST_PART]: { [TARGET]: 40 }, [SpecTimes.SPECS]: { "a": { [TARGET]: 50 }, "b": { [TARGET]: 30, other: 90 }, "c": { other: 90 } } };
    await using folder = await SpecFolder.createAsync(JSON.stringify(times), { a: 1, b: 1, c: 2 * SHORT_BYTES, d: SHORT_BYTES });
    const specs = ["a", "b", "c", "d"];

    const own = await partsOfAsync(2, specs, await SpecTimes.readAsync(folder.path, TARGET));
    const other = await partsOfAsync(2, specs, await SpecTimes.readAsync(folder.path, "other"));

    assert.deepEqual(own, [["b"], ["a", "c", "d"]]);
    assert.deepEqual(other, [["b", "d"], ["a", "c"]]);
  });

  it("runs every spec file of the kit in exactly one of the parts Build and test starts, on each target it splits", async () => {
    const workflow = await readFile(path.join(KIT, "..", "..", ".github", "workflows", "build-and-test.yml"), "utf8");
    const shards = (/^ +shards: (?<shards>.+)$/mu.exec(workflow)?.groups?.["shards"] ?? "").split(" ").map(t => t.split("="));
    const specs = await new AngularTestReport(KIT, "components").listSpecFilesAsync();

    assert.ok(shards.length > 0);
    for (const [name = "", parts = ""] of shards) {
      const target = name.replace("windows", "win32").replace("macos", "darwin");
      const times = await SpecTimes.readAsync(KIT, target);
      const chosen = await partsOfAsync(Number(parts), specs, times);

      assert.ok(times.firstPartSeconds > 0, `${target} has no time of the first part's own work.`);
      assert.ok(chosen.length > 1 && chosen.every(t => t.length > 0), `${target} has an empty part.`);
      assert.deepEqual(chosen.flat().sort(), specs, target);
    }
  });
});

describe("SpecLogTimes", () => {
  const line = (spec: string, milliseconds: number): string => `2026-12-26T19:17:33.0586770Z \u001b[32m ✓\u001b[39m  components (chromium)  ${spec} (100 tests | 2 skipped) ${milliseconds}ms`;

  it("knows the targets' jobs, whole or in parts, and no other job", () => {
    const targets = ["Build and test / macOS x64 (1 of 3)", "Build and test / Windows arm64", "Build and test / Separate test", "Build and test / Merge the parts of macOS x64"];

    assert.deepEqual(targets.map(t => SpecLogTimes.targetOf(t)), ["darwin-x64", "win32-arm64", null, null]);
  });

  it("lists the files that take 3 seconds or more somewhere, with the median of the runs' sums on each target, and keeps the first part's own times", () => {
    const times = new SpecLogTimes();
    times.add("darwin-x64", "11", [line("tests/long.spec.ts", 4000), line("tests/long.spec.ts", 2000), line("tests/short.spec.ts", 2900), line("tests/gone.spec.ts", 9000)].join("\r\n"));
    times.add("darwin-x64", "12", line("tests/long.spec.ts", 20_000));
    times.add("win32-x64", "11", line("tests\\long.spec.ts", 1200));

    const text = times.format(["tests/long.spec.ts", "tests/new.spec.ts", "tests/short.spec.ts"], new JsonFields({ "darwin-x64": 200 }, "times"));

    assert.equal(text, "{\n  \"firstPart\": { \"darwin-x64\": 200 },\n  \"specs\": {\n    \"tests/long.spec.ts\": { \"darwin-x64\": 13, \"win32-x64\": 1 }\n  }\n}\n");
  });

  it("refuses a log that lists no spec file", () => {
    assert.throws(() => new SpecLogTimes().add("darwin-x64", "11", "Build failed"), /The run 11 has a log of darwin-x64 that lists no spec file\.$/u);
  });
});
