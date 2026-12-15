/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { IPageDebugger } from "./interfaces/i-page-debugger.ts";
import { TimeLimit } from "./time-limit.ts";

// The renderer process of each browser session's page, read while the page still answers, so a stall's report can name each process's session (#51).
// Chromium starts the id of each request a page sends with its renderer's process id, so the first one after its session's first command gives it: a
// session runs its test files in frames of one page, which share that page's process. A page's own address is requested by the browser's process,
// whose request ids hold no process id. The network events are turned off again once one gave it, or once the limit passes without one.
export class RendererProcesses {
  private static readonly REQUEST_ID: RegExp = /^(\d+)\.\d+$/u;

  private readonly limit: number;
  private readonly sessions: Set<string> = new Set();
  private readonly processes: Map<string, number> = new Map();

  // The limit, in milliseconds, is how long a page has to send its first request.
  public constructor(limit: number = 30_000) {
    this.limit = limit;
  }

  // Reads the session's renderer's process id, once; a page that can't give it leaves its session without one.
  public async watchAsync(session: string, openAsync: () => Promise<IPageDebugger>): Promise<void> {
    if (this.sessions.has(session))
      return;
    this.sessions.add(session);
    try {
      const page = await openAsync();
      try {
        const process = await TimeLimit.withinAsync(RendererProcesses.readAsync(page), this.limit);
        if (!Object.isNull(process))
          this.processes.set(session, process);
      }
      finally {
        await page.detach();
      }
    }
    catch {
      // The page closed, or its browser has no such session: the report leaves its process out.
    }
  }

  public processOf(session: string): number | undefined {
    return this.processes.get(session);
  }

  private static async readAsync(page: IPageDebugger): Promise<number> {
    const requested = new Promise<number>(resolve => page.on("Network.requestWillBeSent", t => {
      const process = RendererProcesses.REQUEST_ID.exec(t.requestId)?.[1];
      if (!Object.isUndefined(process))
        resolve(Number(process));
    }));
    await page.send("Network.enable");
    return await requested;
  }
}
