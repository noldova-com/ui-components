/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { RunningCommand } from "./running-command.ts";

// The browser commands still running, each with its session, the test file that sent it, if any, and when it started: a test's click, or its
// viewport's resize, runs as a command in Vitest's main process, so a test waiting on one that never ends shows here.
export class BrowserCommandLog {
  private static readonly ORCHESTRATOR: string = "the session's orchestrator";
  private readonly running: Set<RunningCommand> = new Set();
  private readonly files: Map<string, string> = new Map();

  // Records a command that started at the given time, and returns what ends it.
  public start(name: string, session: string, file: string | undefined, now: number): () => void {
    const command = new RunningCommand(name, session, file, now);
    this.running.add(command);
    if (!Object.isUndefined(file))
      this.files.set(session, file);
    return () => {
      this.running.delete(command);
    };
  }

  public sessions(): readonly string[] {
    return [...new Set([...this.running].map(t => t.session))];
  }

  // The test file that sent the session's last command, which is the one the session runs when each file sends one as it starts.
  public fileOf(session: string): string | undefined {
    return this.files.get(session);
  }

  // The session's running commands, oldest first, each with what sent it and for how long it has run; a command with no file comes from the
  // session's orchestrator page, as its viewport's resize does.
  public describe(session: string, now: number, fileName: (file: string) => string): readonly string[] {
    return [...this.running].filter(t => t.session === session).sort((a, b) => a.started - b.started)
      .map(t => `"${t.name}" from ${Object.isUndefined(t.file) ? BrowserCommandLog.ORCHESTRATOR : fileName(t.file)}, running for ${Math.round(now - t.started)} ms`);
  }
}
