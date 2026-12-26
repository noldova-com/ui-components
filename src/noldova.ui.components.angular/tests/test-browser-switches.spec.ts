/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { commands } from "vitest/browser";

describe("The test browser's switches", () => {
  it("turn off Chromium's tasks of the lowest priority, whose lost wake-up can stop a page for ever", async () => {
    expect(await commands.browserCommandLine()).toContain(" --disable-best-effort-tasks ");
  });
});
