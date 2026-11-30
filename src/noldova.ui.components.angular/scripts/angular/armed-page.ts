/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IDebuggerScriptParsedEvent } from "./interfaces/i-debugger-script-parsed-event.ts";
import type { IPageDebugger } from "./interfaces/i-page-debugger.ts";

// A page whose debugger is on: its DevTools session, and the URL of each script it parsed, by the script's id, which the debugger sends for every
// script once it is on and for each one after.
export class ArmedPage {
  public readonly session: IPageDebugger;
  private readonly urls: Map<string, string> = new Map();

  public constructor(session: IPageDebugger) {
    this.session = session;
    session.on("Debugger.scriptParsed", (event: IDebuggerScriptParsedEvent) => this.urls.set(event.scriptId, event.url));
  }

  public urlOf(scriptId: string): string {
    return this.urls.get(scriptId) ?? "";
  }
}
