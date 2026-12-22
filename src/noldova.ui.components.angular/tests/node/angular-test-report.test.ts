/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import { AngularTestReport } from "../../scripts/angular/angular-test-report.ts";

describe("AngularTestReport.listFailedAsync", () => {
  it("names each failed test, and a failed file none of whose tests failed with the message it has", async () => {
    const folder = await fs.mkdtemp(path.join(os.tmpdir(), "angular-test-report-"));
    try {
      const report = path.join(folder, "report.json");
      await fs.writeFile(report, JSON.stringify({
        testResults: [
          {
            name: path.join(folder, "tests", "some.spec.ts"), status: "failed", message: "", assertionResults: [
              { ancestorTitles: ["Some", "suite"], title: "fails", status: "failed" },
              { ancestorTitles: ["Some", "suite"], title: "passes", status: "passed" }]
          },
          { name: path.join(folder, "tests", "unloadable.spec.ts"), status: "failed", message: "It threw while it loaded.", assertionResults: [] },
          {
            name: path.join(folder, "tests", "hook.spec.ts"), status: "failed", message: "", assertionResults: [
              { ancestorTitles: ["Hooked"], title: "never ran", status: "skipped" }]
          },
          { name: path.join(folder, "tests", "passed.spec.ts"), status: "passed", message: "", assertionResults: [{ ancestorTitles: [], title: "passes", status: "passed" }] }]
      }));

      assert.deepEqual(await new AngularTestReport(folder, "components").listFailedAsync(report), [
        "tests/some.spec.ts › Some › suite › fails",
        "tests/unloadable.spec.ts failed outside its tests: It threw while it loaded.",
        "tests/hook.spec.ts failed outside its tests."]);
    }
    finally {
      await fs.rm(folder, { recursive: true });
    }
  });

  it("gives nothing for a run that wrote no report", async () => {
    assert.deepEqual(await new AngularTestReport(".", "components").listFailedAsync("no-such-report.json"), []);
  });
});
