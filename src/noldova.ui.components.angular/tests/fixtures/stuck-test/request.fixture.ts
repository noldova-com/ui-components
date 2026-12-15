/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { it } from "vitest";
import { commands } from "vitest/browser";

declare const STUCK_ADDRESS: string;

declare module "vitest/browser" {
  interface BrowserCommands {
    nameTestFile: () => Promise<void>;
  }
}

await commands.nameTestFile();

it("waits in a request that blocks its page and never ends", () => {
  const request = new XMLHttpRequest();
  request.open("GET", STUCK_ADDRESS, false);
  request.send();
});
