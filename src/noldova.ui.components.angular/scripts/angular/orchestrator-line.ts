/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

// A line the browser API writes on a session's orchestrator socket, whose id is the session's, and what it means.
export class OrchestratorLine {
  public static readonly all: readonly OrchestratorLine[] = [
    new OrchestratorLine(/vitest:browser:api \[([0-9a-f-]{36})\] Browser API connected to orchestrator$/u, "connected"),
    new OrchestratorLine(/vitest:browser:api \[([0-9a-f-]{36})\] Browser API disconnected from orchestrator$/u, "disconnected"),
    new OrchestratorLine(/vitest:browser:api \[([0-9a-f-]{36})\] ignoring the orchestrator connection of a closed session$/u, "refused, its session closed"),
    new OrchestratorLine(/vitest:browser:api \[([0-9a-f-]{36})\] orchestrator did not respond to \d+ heartbeat pings/u, "stopped answering pings")
  ];

  public readonly event: string;
  private readonly pattern: RegExp;

  private constructor(pattern: RegExp, event: string) {
    this.pattern = pattern;
    this.event = event;
  }

  // The session's id when the text is this line, or null.
  public sessionOf(text: string): string | null {
    const match = this.pattern.exec(text);
    return Object.isNull(match) ? null : String(match[1]);
  }
}
