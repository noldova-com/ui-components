/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { ArmedPage } from "./armed-page.ts";
import type { IDebuggerPausedEvent } from "./interfaces/i-debugger-paused-event.ts";
import type { IPageDebugger } from "./interfaces/i-page-debugger.ts";

// What each browser session's page's main thread is doing, read through the Chrome DevTools Protocol. A renderer answers Debugger.enable on its main
// thread only, so a page that is already busy never turns its debugger on, and its debugger is turned on while the page still answers, with its
// breakpoints and `debugger` statements off so they never stop it. The debugger's pause then stops JavaScript that is running, even a loop that
// never yields, and gives its stack; a page whose JavaScript doesn't run within the wait is idle, waiting on something outside it, such as a message
// that never comes.
export class PageStack {
  private static readonly IDLE: string = "idle: no JavaScript ran within %d ms of the debugger's pause, so it waits on something outside it";
  private static readonly SILENT: string = "silent: it didn't answer the debugger's pause within %d ms";
  private static readonly OFF: string = "unread: it stopped answering before its debugger was on";
  private static readonly BUSY: string = "busy, its JavaScript stack:";
  private static readonly ANONYMOUS: string = "<anonymous>";

  private readonly wait: number;
  private readonly debuggers: Map<string, Promise<ArmedPage | null>> = new Map();

  public constructor(wait: number) {
    this.wait = wait;
  }

  public sessions(): readonly string[] {
    return [...this.debuggers.keys()];
  }

  // Turns the session's page's debugger on, once, and ends when it is on or the wait passes; a page that doesn't answer within the wait is tried again
  // on the next call.
  public async armAsync(session: string, openAsync: () => Promise<IPageDebugger>): Promise<void> {
    const arming = this.debuggers.get(session);
    if (!Object.isUndefined(arming)) {
      await arming;
      return;
    }
    const opened = PageStack.withinAsync(PageStack.enableAsync(openAsync), performance.now() + this.wait);
    this.debuggers.set(session, opened);
    if (Object.isNull(await opened))
      this.debuggers.delete(session);
  }

  public async readAsync(session: string): Promise<readonly string[]> {
    const deadline = performance.now() + this.wait;
    const armed = await (this.debuggers.get(session) ?? Promise.resolve(null));
    if (Object.isNull(armed))
      return [PageStack.OFF];
    const debuggerOf = armed.session;
    const paused = new Promise<readonly string[]>(resolve => debuggerOf.once("Debugger.paused", t => resolve(PageStack.framesOf(t, armed))));
    if (Object.isNull(await PageStack.withinAsync(debuggerOf.send("Debugger.pause"), deadline)))
      return [PageStack.SILENT.replace("%d", String(this.wait))];
    const frames = await PageStack.withinAsync(paused, deadline);
    this.debuggers.delete(session);
    // Detaching drops the pause still pending, which would stop an idle page's next JavaScript; a busy page, which never answers a detach, resumes.
    if (Object.isNull(frames)) {
      await PageStack.withinAsync(debuggerOf.detach(), deadline);
      return [PageStack.IDLE.replace("%d", String(this.wait))];
    }
    void debuggerOf.send("Debugger.resume").catch(() => undefined);
    return [PageStack.BUSY, ...frames];
  }

  private static async enableAsync(openAsync: () => Promise<IPageDebugger>): Promise<ArmedPage> {
    const armed = new ArmedPage(await openAsync());
    await armed.session.send("Debugger.enable");
    await armed.session.send("Debugger.setBreakpointsActive", { active: false });
    return armed;
  }

  private static framesOf(event: IDebuggerPausedEvent, armed: ArmedPage): readonly string[] {
    return event.callFrames.map(t => `  at ${t.functionName.length === 0 ? PageStack.ANONYMOUS : t.functionName} ` +
      `(${armed.urlOf(t.location.scriptId)}:${t.location.lineNumber + 1}:${(t.location.columnNumber ?? 0) + 1})`);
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
