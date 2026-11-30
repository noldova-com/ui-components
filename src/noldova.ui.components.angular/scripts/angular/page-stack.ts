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
  private static readonly LATE: string = "unread: its debugger wasn't on within %d ms, as it stopped answering first or the browser was slow";
  private static readonly FAILED: string = "unread: its debugger didn't turn on: ";
  private static readonly THREW: string = "a value that isn't an Error was thrown";
  private static readonly BUSY: string = "busy, its JavaScript stack:";
  private static readonly ANONYMOUS: string = "<anonymous>";

  private readonly wait: number;
  // Each session's page, once its debugger is on, or why it didn't turn on.
  private readonly debuggers: Map<string, Promise<ArmedPage | string>> = new Map();
  private readonly failed: Set<string> = new Set();

  public constructor(wait: number) {
    this.wait = wait;
  }

  public sessions(): readonly string[] {
    return [...this.debuggers.keys()];
  }

  // Turns the session's page's debugger on, once, and ends when it is on or the wait passes. Turning it on goes on past the wait, as a slow browser
  // can still answer, and a page whose debugger failed to turn on is tried again on the next call.
  public async armAsync(session: string, openAsync: () => Promise<IPageDebugger>): Promise<void> {
    const known = this.debuggers.get(session);
    const arming = Object.isUndefined(known) || this.failed.has(session) ? this.startArming(session, openAsync) : known;
    await PageStack.withinAsync(arming, performance.now() + this.wait);
  }

  public async readAsync(session: string): Promise<readonly string[]> {
    const deadline = performance.now() + this.wait;
    const armed = await PageStack.withinAsync(this.debuggers.get(session) ?? Promise.resolve(null), deadline);
    if (Object.isNull(armed))
      return [PageStack.LATE.replace("%d", String(this.wait))];
    if (typeof armed === "string")
      return [`${PageStack.FAILED}${armed}`];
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

  // The page once its debugger is on, or why it didn't turn on.
  private static async enableAsync(openAsync: () => Promise<IPageDebugger>): Promise<ArmedPage | string> {
    try {
      const armed = new ArmedPage(await openAsync());
      await armed.session.send("Debugger.enable");
      await armed.session.send("Debugger.setBreakpointsActive", { active: false });
      return armed;
    }
    catch (error) {
      return error instanceof Error ? error.message : PageStack.THREW;
    }
  }

  private startArming(session: string, openAsync: () => Promise<IPageDebugger>): Promise<ArmedPage | string> {
    this.failed.delete(session);
    const arming = PageStack.enableAsync(openAsync);
    this.debuggers.set(session, arming);
    void arming.then(t => {
      if (typeof t === "string" && this.debuggers.get(session) === arming)
        this.failed.add(session);
    });
    return arming;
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
