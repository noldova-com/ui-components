/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";
import type { Browser, Page } from "playwright";

import { BrowserCommandLog } from "../../scripts/angular/browser-command-log.ts";
import { PageStack } from "../../scripts/angular/page-stack.ts";
import { ProcessRunner } from "../../scripts/processes/process-runner.ts";

const vitest = fileURLToPath(new URL("../../../../node_modules/vitest/vitest.mjs", import.meta.url));
const fixture = fileURLToPath(new URL("../fixtures/stuck-test/", import.meta.url));
// Far past the fixture's limits, so a reporter that never fires fails the test rather than hang it.
const runLimit = 120_000;

const runFixtureAsync = async (name: string): Promise<{ readonly exitCode: number | null; readonly lines: readonly string[] }> => {
  const result = await new ProcessRunner().captureAsync(process.execPath, [vitest, "run", "--config", "vitest.config.mts"], fixture, runLimit,
    { ...process.env, NOLDOVA_STUCK_FIXTURE: name });
  return { exitCode: result.exitCode, lines: result.text.split(/\r?\n/u) };
};

describe("BrowserCommandLog", () => {
  it("names each session's running commands, oldest first, with what sent them and for how long, and forgets each that ended", () => {
    const log = new BrowserCommandLog();
    log.start("__vitest_click", "first", "/repository/tests/a.spec.ts", 2_000);
    log.start("__vitest_viewport", "first", undefined, 1_000);
    const end = log.start("__vitest_viewport", "second", "/repository/tests/b.spec.ts", 1_500);
    end();

    assert.deepEqual([log.sessions(), log.describe("first", 3_500, t => t.replace("/repository/", "")), log.describe("second", 3_500, t => t)], [
      ["first"],
      ["\"__vitest_viewport\" from the session's orchestrator, running for 2500 ms", "\"__vitest_click\" from tests/a.spec.ts, running for 1500 ms"],
      []
    ]);
  });
});

describe("PageStack", () => {
  let browser: Browser | null = null;
  const pageAsync = async (): Promise<Page> => {
    browser ??= await chromium.launch();
    return await browser.newPage();
  };

  after(async () => {
    await browser?.close();
  });

  it("gives the JavaScript stack of a page whose main thread never yields after its debugger is on", async () => {
    const page = await pageAsync();
    const stack = new PageStack(5_000);
    await stack.armAsync(page);
    await page.addScriptTag({ content: "function spinForever() { while (performance.now() >= 0); } function startSpinning() { spinForever(); } setTimeout(startSpinning, 0);" });

    const lines = await stack.readAsync(page);

    assert.deepEqual([lines[0], lines.slice(1, 3).map(t => t.trim().split(" ")[1])], ["busy, its JavaScript stack:", ["spinForever", "startSpinning"]]);
  });

  it("calls a page idle when no JavaScript runs within the wait, and leaves it running", async () => {
    const page = await pageAsync();
    const stack = new PageStack(500);
    await stack.armAsync(page);

    const lines = await stack.readAsync(page);

    assert.deepEqual([lines, await page.evaluate(() => 1 + 1)], [["idle: no JavaScript ran within 500 ms of the debugger's pause, so it waits on something outside it"], 2]);
  });

  it("leaves a page whose debugger is on running past a debugger statement", async () => {
    const page = await pageAsync();
    await new PageStack(5_000).armAsync(page);
    // A debugger statement that stopped the page would never answer, so a bound far past the evaluation's time names that.
    const stopped = new Promise<string>(resolve => setTimeout(() => resolve("stopped"), 5_000).unref());

    assert.equal(await Promise.race([page.evaluate("debugger; 1 + 1"), stopped]), 2);
  });

  it("names a page that stopped answering before its debugger was on", async () => {
    const page = await pageAsync();

    assert.deepEqual(await new PageStack(500).readAsync(page), ["unread: it stopped answering before its debugger was on"]);
  });
});

describe("StuckTestReporter", () => {
  it("names a test whose page never yields, with its page's stack, and stops the run with exit code 1", async () => {
    const run = await runFixtureAsync("busy");

    assert.deepEqual([run.exitCode, run.lines.includes("  busy.fixture.ts > spins without yielding"), run.lines.some(t => t.startsWith("  page: busy")),
      run.lines.some(t => /^ +at spinForever \(.+busy\.fixture\.ts:\d+:\d+\)$/u.test(t))], [1, true, true, true], run.lines.join("\n"));
  });

  it("names a file whose import never settles, alone, once its load limit passes, and stops the run with exit code 1", async () => {
    const run = await runFixtureAsync("loading");

    assert.deepEqual([run.exitCode, run.lines.includes("  loading.fixture.ts"), run.lines.some(t => t.startsWith("  loading.fixture.ts > "))], [1, true, false], run.lines.join("\n"));
  });
});
