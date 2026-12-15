/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { commands } from "vitest/browser";

declare module "vitest/browser" {
  interface BrowserCommands {
    nameTestFile: () => Promise<void>;
  }
}

// Tells the stuck test reporter which test file this browser session starts, as a docs test may send no command of its own (#51).
await commands.nameTestFile();
