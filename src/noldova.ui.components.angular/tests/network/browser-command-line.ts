/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IProviderCommandContext } from "./interfaces/i-provider-command-context.ts";
import type { ISystemInfo } from "./interfaces/i-system-info.ts";

// The browser command that gives a spec the command line its browser runs with. Chromium names it to a session on the whole browser alone.
export class BrowserCommandLine {
  private static readonly METHOD: string = "SystemInfo.getInfo";

  public readonly read: (context: IProviderCommandContext) => Promise<string> = async ({ provider }) => {
    const session = await provider.browser?.newBrowserCDPSession();
    if (session === undefined)
      throw new Error("The spec's browser isn't running, or has no Chrome DevTools Protocol.");
    try {
      return ((await session.send(BrowserCommandLine.METHOD)) as ISystemInfo).commandLine;
    } finally {
      await session.detach();
    }
  };
}
