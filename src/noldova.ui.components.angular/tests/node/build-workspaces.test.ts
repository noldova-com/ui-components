/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ProcessRunner } from "../../scripts/processes/process-runner.ts";
import { NpmFakeRun } from "./fixtures/npm-fake-run.fixture.ts";
import { NpmFakeFixture } from "./fixtures/npm-fake.fixture.ts";

const KIT = JSON.stringify(["run", "build:components", "--"]);
const DOCS = JSON.stringify(["run", "build:docs"]);

class BuildOutcome {
  public readonly calls: readonly string[];
  public readonly output: string;

  public constructor(calls: readonly string[], output: string) {
    this.calls = calls;
    this.output = output;
  }

  public static async runAsync(separateTest: string | null): Promise<BuildOutcome> {
    await using npm = await NpmFakeFixture.createAsync([new NpmFakeRun(0, []), new NpmFakeRun(0, [])], "\n");
    const { NOLDOVA_SEPARATE_TEST: _separate, ...inherited } = process.env;
    const environment = { ...inherited, npm_execpath: npm.script, npm_config_logs_dir: npm.folder, ...separateTest === null ? {} : { NOLDOVA_SEPARATE_TEST: separateTest } };
    const result = await new ProcessRunner().captureAsync(process.execPath, ["scripts/build-workspaces.ts"], process.cwd(), 60_000, environment);
    assert.equal(result.exitCode, 0, result.text);
    return new BuildOutcome(await npm.readCallsAsync(), result.output.trim());
  }
}

describe("BuildWorkspaces", () => {
  it("builds the kit, then the docs site, and says nothing of its own", async () => {
    const outcome = await BuildOutcome.runAsync(null);

    assert.deepEqual(outcome.calls, [KIT, DOCS]);
    assert.equal(outcome.output, "");
  });

  it("builds the docs site when the variable is empty or names another part", async () => {
    for (const separateTest of ["", "angular"])
      assert.deepEqual((await BuildOutcome.runAsync(separateTest)).calls, [KIT, DOCS]);
  });

  it("builds only the kit when the docs site has a job of its own, and says so", async () => {
    const outcome = await BuildOutcome.runAsync("docs");

    assert.deepEqual(outcome.calls, [KIT]);
    assert.equal(outcome.output, "The docs site isn't built here: the CI run's \"Separate test\" job builds and tests it.");
  });
});
