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

describe("NodeTestFailures", () => {
  const folder = "tests/node/fixtures/failed-run";
  const reportAsync = async (...options: readonly string[]): Promise<readonly string[]> => {
    // Node's runner marks its tests' processes with the first, which stops a run within a test, and gathers their coverage by the second.
    const { NODE_TEST_CONTEXT: _context, NODE_V8_COVERAGE: _coverage, ...environment } = process.env;
    const result = await new ProcessRunner().captureAsync(process.execPath, ["--import", "./scripts/source-imports.ts", "--test",
      "--test-reporter=./scripts/node-test-failures.ts", "--test-reporter-destination=stdout", ...options], process.cwd(), 60_000, environment);
    assert.equal(result.exitCode, 1, result.text);
    return result.output.trimEnd().split("\n");
  };

  it("names each failed test by its file and titles, and a file that throws while it loads, but no suite, passed test or one still to do", async () => {
    assert.deepEqual(await reportAsync(`${folder}/failing-tests.ts`, `${folder}/unloadable.ts`), [
      `${folder}/failing-tests.ts › A suite › within it › fails`,
      `${folder}/failing-tests.ts › fails outside a suite`,
      `${folder}/unloadable.ts`]);
  });

  it("says that the coverage gate was missed, and names each place no test reached", async () => {
    const lines = await reportAsync("--experimental-test-coverage", `--test-coverage-include=${folder}/half-covered.ts`, "--test-coverage-functions=100",
      "--test-name-pattern=passes", `${folder}/failing-tests.ts`);

    assert.match(lines[0] ?? String.empty, /function coverage does not meet threshold of 100%/);
    assert.deepEqual(lines.slice(1), [`function uncovered at ${folder}/half-covered.ts:14`,
      ...[15, 16].map(t => `line at ${folder}/half-covered.ts:${t}`)]);
  });
});
