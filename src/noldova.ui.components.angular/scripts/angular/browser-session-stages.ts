/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { ProcessRunner } from "../processes/process-runner.ts";

// How far each browser session of a part got, from the debug lines Vitest writes with DEBUG naming its namespaces: the Playwright provider's
// last stage, whose last, "browser page is created, opening", means the page's loading began, and what the session's orchestrator socket did,
// which Vitest's browser API logs by the session's id. Vitest's own error, when the sessions don't connect, names one session and no stage.
export class BrowserSessionStages {
  public static readonly namespaces: readonly string[] = ["vitest:browser:playwright", "vitest:browser:api"];
  private static readonly DEBUG_VARIABLE: string = "DEBUG";
  private static readonly CONNECT_FAILURE: string = "Failed to connect to the browser session";
  private static readonly COLOR: RegExp = /\u001b\[[0-9;]*m/gu;
  private static readonly SESSION_LINE: RegExp = /vitest:browser:playwright \[([0-9a-f-]{36})\]\[[^\]]+\] (.+)$/u;
  private static readonly BROWSER_LINE: RegExp = /vitest:browser:playwright \[[^\]]+\] (.+)$/u;
  // The browser API's lines on a session's orchestrator socket, whose id is the session's, and what each means.
  private static readonly ORCHESTRATOR_LINES: readonly (readonly [RegExp, string])[] = [
    [/vitest:browser:api \[([0-9a-f-]{36})\] Browser API connected to orchestrator$/u, "connected"],
    [/vitest:browser:api \[([0-9a-f-]{36})\] Browser API disconnected from orchestrator$/u, "disconnected"],
    [/vitest:browser:api \[([0-9a-f-]{36})\] ignoring the orchestrator connection of a closed session$/u, "refused, its session closed"],
    [/vitest:browser:api \[([0-9a-f-]{36})\] orchestrator did not respond to \d+ heartbeat pings/u, "stopped answering pings"]
  ];
  // One per command a test runs, so the log leaves them out.
  private static readonly COMMAND_LINE: RegExp = /vitest:browser:api \[[^\]]+\] Triggering command /u;
  private static readonly NO_LINE: string = "no line from the Playwright provider";

  private readonly sessions: Map<string, string> = new Map();
  private readonly orchestrators: Map<string, string[]> = new Map();
  private browser: string = BrowserSessionStages.NO_LINE;
  private isFailed: boolean = false;

  // DEBUG with the namespaces added to any the environment already names.
  public static debugOf(current: string | undefined): string {
    return [...Object.isUndefined(current) || current.length === 0 ? [] : [current], ...BrowserSessionStages.namespaces].join(",");
  }

  // Runs an Angular test run with DEBUG naming the namespaces too, reading each line of its output, and returns its exit code; the kit's parts and
  // the docs site's run both start through it, so each one's log shows how far its browser sessions got.
  public async runAsync(runner: ProcessRunner, command: string, commandArguments: readonly string[], directory: string,
    environment: NodeJS.ProcessEnv = process.env): Promise<number | null> {
    const debug = BrowserSessionStages.debugOf(environment[BrowserSessionStages.DEBUG_VARIABLE]);
    return await runner.runReadingLinesAsync(command, commandArguments, directory, { ...environment, [BrowserSessionStages.DEBUG_VARIABLE]: debug }, t => this.read(t));
  }

  // Reads a line of the part's output, and says whether the log shows it.
  public read(line: string): boolean {
    const text = line.replace(BrowserSessionStages.COLOR, "").trimEnd();
    if (text.includes(BrowserSessionStages.CONNECT_FAILURE))
      this.isFailed = true;
    if (BrowserSessionStages.COMMAND_LINE.test(text))
      return false;
    const session = BrowserSessionStages.SESSION_LINE.exec(text);
    if (!Object.isNull(session)) {
      this.sessions.set(String(session[1]), String(session[2]));
      return true;
    }
    const browser = BrowserSessionStages.BROWSER_LINE.exec(text);
    if (!Object.isNull(browser)) {
      this.browser = String(browser[1]);
      return true;
    }
    for (const [pattern, event] of BrowserSessionStages.ORCHESTRATOR_LINES) {
      const orchestrator = pattern.exec(text);
      if (!Object.isNull(orchestrator)) {
        const id = String(orchestrator[1]);
        this.orchestrators.set(id, [...this.orchestrators.get(id) ?? [], event]);
      }
    }
    return true;
  }

  // Nothing when every session connected; otherwise the browser's last stage, and each session's with what its orchestrator did.
  public report(): readonly string[] {
    if (!this.isFailed)
      return [];
    const ids = [...new Set([...this.sessions.keys(), ...this.orchestrators.keys()])];
    return [
      `A browser session of this part didn't connect within Vitest's connect timeout. The browser's last stage: ${this.browser}.`,
      ...ids.length === 0 ? ["No session reached the Playwright provider."] : ids.map(t => `Session ${t}: ${this.stageOf(t)}; ${this.orchestratorOf(t)}.`)
    ];
  }

  private stageOf(id: string): string {
    const stage = this.sessions.get(id);
    return Object.isUndefined(stage) ? "no provider stage" : `last provider stage "${stage}"`;
  }

  private orchestratorOf(id: string): string {
    const events = this.orchestrators.get(id);
    return Object.isUndefined(events) ? "its orchestrator never connected" : `its orchestrator ${events.join(", then ")}`;
  }
}
