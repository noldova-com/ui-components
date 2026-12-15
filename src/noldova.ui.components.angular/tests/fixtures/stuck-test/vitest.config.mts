/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

import { StuckTestLimits } from "../../../scripts/angular/stuck-test-limits.ts";
import { StuckTestPlugin } from "../../../scripts/angular/stuck-test-plugin.ts";

// The stuck test reporter's run, in tests/node/stuck-test-reporter.test.ts: Vitest's own browser mode on the one fixture NOLDOVA_STUCK_FIXTURE names,
// with short test limits, so a file that stops its page is named within seconds, though a page's debugger has the default 5 s to turn on. A file is
// queued only once the browser takes it, so the load limit also covers Chromium's start, which took 4.2 s on CI's macOS x64 runner: it is the default
// unless NOLDOVA_STUCK_LOAD sets a short one, as the run of a file that never loads does. NOLDOVA_STUCK_ARM_EARLY=1, as in the kit's configuration,
// turns each page's debugger on before its first command, NOLDOVA_STUCK_TRACE=1, as in the docs site's run, keeps Chromium's trace, and
// NOLDOVA_STUCK_ADDRESS gives the address that never answers. Its port is its own, as the Node tests run side by side. The reporter comes from its
// plugin, as in the kit's configuration. A stopped run waits up to its teardown limit for its browser to close, which a stopped page holds, so that
// limit is short too.
const load = Number(process.env["NOLDOVA_STUCK_LOAD"] ?? StuckTestLimits.DEFAULT.load);

export default defineConfig({
  plugins: [new StuckTestPlugin(new StuckTestLimits(250, 1_000, load, 5_000), process.env["NOLDOVA_STUCK_ARM_EARLY"] === "1", process.env["NOLDOVA_STUCK_TRACE"] === "1")],
  define: { STUCK_ADDRESS: JSON.stringify(process.env["NOLDOVA_STUCK_ADDRESS"] ?? "") },
  test: {
    include: [`${process.env["NOLDOVA_STUCK_FIXTURE"]}.fixture.ts`],
    api: { port: 24318, host: "127.0.0.1" },
    testTimeout: 1_000,
    hookTimeout: 1_000,
    teardownTimeout: 1_000,
    browser: {
      enabled: true,
      commands: { nameTestFile: () => undefined },
      headless: true,
      provider: playwright(),
      instances: [{ browser: "chromium" }]
    }
  }
});
