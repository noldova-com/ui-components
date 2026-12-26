/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

import { BrowserSessionDiagnostics } from "./scripts/angular/browser-session-diagnostics.ts";
import { ChromiumSwitches } from "./scripts/angular/chromium-switches.ts";
import { StuckTestLimits } from "./scripts/angular/stuck-test-limits.ts";
import { StuckTestPlugin } from "./scripts/angular/stuck-test-plugin.ts";
import { ShortScreenshotNames } from "./src/testing/node/short-screenshot-names.ts";
import { ClassMetadataCoverage } from "./tests/coverage/class-metadata-coverage.ts";
import { BrowserCommandLine } from "./tests/network/browser-command-line.ts";
import { ClosedPort } from "./tests/network/closed-port.ts";
import { FailedModuleRequests } from "./tests/network/failed-module-requests.ts";
import { KeptConnections } from "./tests/network/kept-connections.ts";
import { ScriptedRefusal } from "./tests/network/scripted-refusal.ts";
import { ScriptedResourceError } from "./tests/network/scripted-resource-error.ts";
import { ScriptedStall } from "./tests/network/scripted-stall.ts";
import { StalledProbe } from "./tests/network/stalled-probe.ts";

const project = pathToFileURL(`${process.cwd()}/`);
const compilerOptions: { paths: Record<string, string[]> } = JSON.parse(readFileSync(new URL("./tsconfig.json", project), "utf8")).compilerOptions;
const wildcard = "*";
const special = /[.*+?^${}()|[\]\\]/gu;

const aliasOf = (name: string, target: string): { find: string | RegExp; replacement: string } => name.endsWith(wildcard)
  ? { find: new RegExp(`^${name.slice(0, -wildcard.length).replace(special, "\\$&")}(.*)$`, "u"), replacement: `${fileURLToPath(new URL(target.slice(0, -wildcard.length), project))}$1` }
  : { find: name, replacement: fileURLToPath(new URL(target, project)) };

const cacheDir = fileURLToPath(new URL("../../node_modules/.vite", import.meta.url));

// The specs' one hang limit, for tests and hooks: at least three times the slowest test in main's runs on any target, as README's Checks gives it. A
// test's time there includes its beforeEach and afterEach hooks. The beforeAll hooks, under the same limit and outside that figure, are the shared
// setup's media reset and the pointer's first move out of the page, and the TypeScript grammar's warm, in every kit spec file, the two language specs' grammar loads and the tokenizer spec's
// first tokenizer, whose afterAll, the only one besides the shared setup's look check, disposes it; README gives the slowest. A test that reaches it is a bug to fix, never a reason to
// raise it.
const hangLimit = 30_000;
// Every poll's bound: half the hang limit, so a poll that never passes fails first, naming what it waited for, and stops before the test's limit.
const pollLimit = hangLimit / 2;
// One recorder gives both the command that watches the page and the one a spec marks a module it fails on purpose with.
const failedModuleRequests = new FailedModuleRequests();
// The stuck test reporter turns a page's debugger on only once the run stops, so a busy page reads unread, in CI and its flake-proof runs too;
// NOLDOVA_STUCK_ARM_EARLY=1 turns each on from its first command, for a busy page's stack in a run on this computer or a test machine.
const isStuckArmedEarly = process.env["NOLDOVA_STUCK_ARM_EARLY"] === "1";
// Chromium's own trace names what a stopped page's main thread waits on. A browser records one trace at a time and the kit's tracing tests record
// theirs, so only a run whose script sets NOLDOVA_STUCK_TRACE=1, the docs site's, keeps one.
const isStuckTraced = process.env["NOLDOVA_STUCK_TRACE"] === "1";

// The Angular builder makes each test project from this file's test, resolve, optimizeDeps and plugins alone, so the project's Vite cache comes from a plugin;
// "pre" sets it before Vitest adds its vitest/<project> folder under it.
export default defineConfig({
  plugins: [
    new ClassMetadataCoverage(),
    new KeptConnections(),
    new BrowserSessionDiagnostics(),
    new ChromiumSwitches(playwright, ChromiumSwitches.NO_BACKGROUND_TASKS),
    new StuckTestPlugin(StuckTestLimits.DEFAULT, isStuckArmedEarly, isStuckTraced),
    { name: "noldova:cache-dir", config: { order: "pre", handler: () => ({ cacheDir }) } }
  ],
  resolve: {
    alias: Object.entries(compilerOptions.paths).map(([name, targets]) => aliasOf(name, String(targets[0])))
  },
  test: {
    // The servers listen on 127.0.0.1, and the test page loads from it, so the browser resolves no name: on "localhost" they listened on ::1 alone, as
    // Node resolves it on Windows, and a browser request was at times refused there while Node still connected on ::1.
    api: { port: 24315, host: "127.0.0.1" },
    // __vitest_screenshot replaces Vitest's own screenshot command, so a failure screenshot whose name is too long for a file still saves.
    // nameTestFile does nothing: the stuck test reporter reads which file sent it.
    browser: { commands: { nameTestFile: () => undefined, watchFailedModuleRequests: failedModuleRequests.watch, expectFailedModuleRequest: failedModuleRequests.expectFailure, closedPort: new ClosedPort().find, browserCommandLine: new BrowserCommandLine().read, scriptedRefusal: new ScriptedRefusal().print,
      scriptedStall: new ScriptedStall().print, scriptedResourceError: new ScriptedResourceError().print, stalledProbe: new StalledProbe().read, __vitest_screenshot: new ShortScreenshotNames().screenshot } },
    attachmentsDir: fileURLToPath(new URL("../../.vitest/attachments", import.meta.url)),
    expect: { poll: { timeout: pollLimit } },
    hookTimeout: hangLimit,
    testTimeout: hangLimit,
    coverage: {
      reportsDirectory: fileURLToPath(new URL("../../_build/angular-coverage", import.meta.url))
    }
  }
});
