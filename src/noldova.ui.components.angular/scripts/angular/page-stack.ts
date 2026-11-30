/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { CDPSession, Page } from "playwright";

// What a browser page's main thread is doing, read through the Chrome DevTools Protocol. A renderer answers Debugger.enable on its main thread only,
// so a page that is already busy never turns its debugger on, and its debugger is turned on while the page still answers, with its breakpoints and
// `debugger` statements off so they never stop it. The debugger's pause then stops JavaScript that is running, even a loop that never yields, and
// gives its stack; a page whose JavaScript doesn't run within the wait is idle, waiting on something outside it, such as a message that never comes.
export class PageStack {
  private static readonly IDLE: string = "idle: no JavaScript ran within %d ms of the debugger's pause, so it waits on something outside it";
  private static readonly SILENT: string = "silent: it didn't answer the debugger's pause within %d ms";
  private static readonly OFF: string = "unread: it stopped answering before its debugger was on";
  private static readonly BUSY: string = "busy, its JavaScript stack:";
  private static readonly ANONYMOUS: string = "<anonymous>";

  private readonly wait: number;
  private readonly sessions: WeakMap<Page, Promise<CDPSession | null>> = new WeakMap();

  public constructor(wait: number) {
    this.wait = wait;
  }

  // Turns the page's debugger on, once; a page that doesn't answer within the wait is tried again on the next call.
  public async armAsync(page: Page): Promise<void> {
    if (this.sessions.has(page))
      return;
    const session = PageStack.withinAsync(this.openAsync(page), performance.now() + this.wait);
    this.sessions.set(page, session);
    if (Object.isNull(await session))
      this.sessions.delete(page);
  }

  public async readAsync(page: Page): Promise<readonly string[]> {
    const deadline = performance.now() + this.wait;
    const session = await (this.sessions.get(page) ?? Promise.resolve(null));
    if (Object.isNull(session))
      return [PageStack.OFF];
    const paused = new Promise<readonly string[]>(resolve => session.once("Debugger.paused", t => resolve(t.callFrames.map(f =>
      `  at ${f.functionName.length === 0 ? PageStack.ANONYMOUS : f.functionName} (${f.url}:${f.location.lineNumber + 1}:${(f.location.columnNumber ?? 0) + 1})`))));
    if (Object.isNull(await PageStack.withinAsync(session.send("Debugger.pause"), deadline)))
      return [PageStack.SILENT.replace("%d", String(this.wait))];
    const frames = await PageStack.withinAsync(paused, deadline);
    // Detaching drops a pause still pending, which would stop an idle page's next JavaScript; a busy page never answers a detach, so it isn't awaited.
    this.sessions.delete(page);
    if (Object.isNull(frames)) {
      await PageStack.withinAsync(session.detach(), deadline);
      return [PageStack.IDLE.replace("%d", String(this.wait))];
    }
    void session.send("Debugger.resume").catch(() => undefined);
    return [PageStack.BUSY, ...frames];
  }

  private async openAsync(page: Page): Promise<CDPSession> {
    const session = await page.context().newCDPSession(page);
    await session.send("Debugger.enable");
    await session.send("Debugger.setBreakpointsActive", { active: false });
    return session;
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
