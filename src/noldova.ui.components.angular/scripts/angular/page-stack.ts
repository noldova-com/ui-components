/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { CDPSession, Page } from "playwright";

// What a browser page's main thread is doing, read through the Chrome DevTools Protocol: the debugger's pause stops JavaScript that is running,
// even a loop that never yields, and gives its stack; a page whose JavaScript doesn't run within the wait is idle, waiting on something outside it,
// such as a message that never comes; a page whose renderer doesn't answer the protocol at all is neither.
export class PageStack {
  private static readonly IDLE: string = "idle: no JavaScript ran within %d ms of the debugger's pause, so it waits on something outside it";
  private static readonly SILENT: string = "silent: it didn't answer the debugger within %d ms";
  private static readonly BUSY: string = "busy, its JavaScript stack:";
  private static readonly ANONYMOUS: string = "<anonymous>";

  private readonly wait: number;

  public constructor(wait: number) {
    this.wait = wait;
  }

  public async readAsync(page: Page): Promise<readonly string[]> {
    const deadline = performance.now() + this.wait;
    const session = await PageStack.withinAsync(page.context().newCDPSession(page), deadline);
    if (Object.isNull(session))
      return [PageStack.SILENT.replace("%d", String(this.wait))];
    try {
      return await this.pauseAsync(session, deadline);
    }
    finally {
      // A pause still pending would stop the page's next JavaScript; detaching drops it.
      await session.detach().catch(() => undefined);
    }
  }

  private async pauseAsync(session: CDPSession, deadline: number): Promise<readonly string[]> {
    const paused = new Promise<readonly string[]>(resolve => session.once("Debugger.paused", t => resolve(t.callFrames.map(f =>
      `  at ${f.functionName.length === 0 ? PageStack.ANONYMOUS : f.functionName} (${f.url}:${f.location.lineNumber + 1}:${(f.location.columnNumber ?? 0) + 1})`))));
    const answered = await PageStack.withinAsync(session.send("Debugger.enable").then(() => session.send("Debugger.pause")), deadline);
    if (Object.isNull(answered))
      return [PageStack.SILENT.replace("%d", String(this.wait))];
    const frames = await PageStack.withinAsync(paused, deadline);
    if (Object.isNull(frames))
      return [PageStack.IDLE.replace("%d", String(this.wait))];
    await PageStack.withinAsync(session.send("Debugger.resume"), deadline);
    return [PageStack.BUSY, ...frames];
  }

  // The promise's value, or null once the deadline passes first; a promise that rejects counts as one that never answered.
  private static withinAsync<T>(promise: Promise<T>, deadline: number): Promise<T | null> {
    let timer: NodeJS.Timeout | undefined;
    const late = new Promise<null>(resolve => {
      timer = setTimeout(() => resolve(null), Math.max(deadline - performance.now(), 0));
    });
    return Promise.race([promise.catch(() => null), late]).finally(() => clearTimeout(timer));
  }
}
