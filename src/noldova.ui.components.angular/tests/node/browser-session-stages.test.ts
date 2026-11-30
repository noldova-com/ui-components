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

import { BrowserSessionStages } from "../../scripts/angular/browser-session-stages.ts";
import { ProcessRunner } from "../../scripts/processes/process-runner.ts";

const first = "397f7ded-963d-4253-aaef-4eef1763e177";
const second = "cf5081ee-9d59-4d53-809e-333e7376638b";
const failure = "Error: Failed to connect to the browser session \"397f7ded-963d-4253-aaef-4eef1763e177\" [components (chromium)] within the timeout.";

// A debug line as the debug package writes it to a stream that is no terminal: the time, the namespace, then the message.
const line = (message: string): string => `2026-11-30T04:51:39.165Z ${BrowserSessionStages.namespace} ${message}`;

const reportOf = (lines: readonly string[]): readonly string[] => {
  const stages = new BrowserSessionStages();
  for (const t of lines)
    stages.read(t);
  return stages.report();
};

describe("BrowserSessionStages", () => {
  it("reports nothing when no session failed to connect, whatever stages it read", () => {
    assert.deepEqual(reportOf([line("[chromium] prewarming the browser"), line(`[${first}][chromium] the page is ready`)]), []);
  });

  it("names the browser's last stage and each session's when a session failed to connect", () => {
    assert.deepEqual(reportOf([
      line("[chromium] prewarming the browser"),
      line(`[${first}][chromium] creating the browser page for http://localhost:24316/__vitest_test__/?sessionId=${first}`),
      line(`[${second}][chromium] creating the browser page for http://localhost:24316/__vitest_test__/?sessionId=${second}`),
      line("[chromium] adopting the prewarmed browser"),
      line(`[${first}][chromium] the page is ready`),
      failure
    ]), [
      "A browser session of this part didn't connect within Vitest's connect timeout. The browser's last stage: adopting the prewarmed browser.",
      `Session ${first}'s last stage: the page is ready.`,
      `Session ${second}'s last stage: creating the browser page for http://localhost:24316/__vitest_test__/?sessionId=${second}.`
    ]);
  });

  it("reads lines with color codes and a carriage return as their text", () => {
    assert.deepEqual(reportOf([`\u001b[31m${line(`[${first}][chromium] the context is ready`)}\u001b[39m\r`, `\u001b[31m${failure}\u001b[39m`]), [
      "A browser session of this part didn't connect within Vitest's connect timeout. The browser's last stage: no line from the Playwright provider.",
      `Session ${first}'s last stage: the context is ready.`
    ]);
  });

  it("says no session reached the provider when the part wrote none of its lines", () => {
    assert.deepEqual(reportOf([failure]), [
      "A browser session of this part didn't connect within Vitest's connect timeout. The browser's last stage: no line from the Playwright provider.",
      "No session reached the Playwright provider."
    ]);
  });

  it("adds its namespace to the DEBUG the environment names, or names it alone", () => {
    assert.deepEqual([BrowserSessionStages.debugOf(undefined), BrowserSessionStages.debugOf(""), BrowserSessionStages.debugOf("vite:deps")], [
      BrowserSessionStages.namespace, BrowserSessionStages.namespace, `vite:deps,${BrowserSessionStages.namespace}`]);
  });
});

describe("ProcessRunner.runReadingErrorsAsync", () => {
  it("hands each whole line of the error output to its reader, a line split across writes and the last unended one included, and returns the exit code", async () => {
    const lines: string[] = [];
    const script = "process.stderr.write('one\\ntw', () => process.stderr.write('o\\nthree', () => process.exit(3)));";

    const exitCode = await new ProcessRunner().runReadingErrorsAsync(process.execPath, ["-e", script], process.cwd(), process.env, t => lines.push(t));

    assert.deepEqual([exitCode, lines], [3, ["one", "two", "three"]]);
  });
});
