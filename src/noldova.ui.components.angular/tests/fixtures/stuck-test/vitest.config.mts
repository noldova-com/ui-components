/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { fileURLToPath } from "node:url";

import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

// The stuck test reporter's run, in tests/node/stuck-test-reporter.test.ts: Vitest's own browser mode on the one fixture NOLDOVA_STUCK_FIXTURE names,
// with short limits, so a file that stops its page, or never loads, is named within seconds. Its port is its own, as the Node tests run side by side.
// The reporter loads by its path, with its limits as options, as the kit's and the docs site's runs load it.
export default defineConfig({
  test: {
    reporters: ["default", [fileURLToPath(new URL("../../../scripts/angular/stuck-test-reporter.ts", import.meta.url)), { check: 250, margin: 1_000, load: 3_000, pause: 2_000 }]],
    include: [`${process.env["NOLDOVA_STUCK_FIXTURE"]}.fixture.ts`],
    api: { port: 24318, host: "127.0.0.1" },
    testTimeout: 1_000,
    hookTimeout: 1_000,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: "chromium" }]
    }
  }
});
