/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

// The last stage each browser session of a part reached, from the debug lines of Vitest's Playwright provider, which the part
// writes with DEBUG naming the namespace. Vitest's own error, when the sessions don't connect, names one session and no stage.
export class BrowserSessionStages {
  public static readonly namespace: string = "vitest:browser:playwright";
  private static readonly CONNECT_FAILURE: string = "Failed to connect to the browser session";
  private static readonly COLOR: RegExp = /\u001b\[[0-9;]*m/gu;
  private static readonly SESSION_LINE: RegExp = /vitest:browser:playwright \[([0-9a-f-]{36})\]\[[^\]]+\] (.+)$/u;
  private static readonly BROWSER_LINE: RegExp = /vitest:browser:playwright \[[^\]]+\] (.+)$/u;
  private static readonly NO_LINE: string = "no line from the Playwright provider";

  private readonly sessions: Map<string, string> = new Map();
  private browser: string = BrowserSessionStages.NO_LINE;
  private isFailed: boolean = false;

  // DEBUG with the namespace added to any the environment already names.
  public static debugOf(current: string | undefined): string {
    return Object.isUndefined(current) || current.length === 0 ? BrowserSessionStages.namespace : `${current},${BrowserSessionStages.namespace}`;
  }

  public read(line: string): void {
    const text = line.replace(BrowserSessionStages.COLOR, "").trimEnd();
    if (text.includes(BrowserSessionStages.CONNECT_FAILURE))
      this.isFailed = true;
    const session = BrowserSessionStages.SESSION_LINE.exec(text);
    if (!Object.isNull(session)) {
      this.sessions.set(String(session[1]), String(session[2]));
      return;
    }
    const browser = BrowserSessionStages.BROWSER_LINE.exec(text);
    if (!Object.isNull(browser))
      this.browser = String(browser[1]);
  }

  // Nothing when every session connected; otherwise the browser's last stage and each session's.
  public report(): readonly string[] {
    if (!this.isFailed)
      return [];
    return [
      `A browser session of this part didn't connect within Vitest's connect timeout. The browser's last stage: ${this.browser}.`,
      ...this.sessions.size === 0 ? ["No session reached the Playwright provider."] : [...this.sessions].map(([id, stage]) => `Session ${id}'s last stage: ${stage}.`)
    ];
  }
}
