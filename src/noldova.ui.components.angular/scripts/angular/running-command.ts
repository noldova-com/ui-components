/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// A browser command still running: its name, the session that sent it, the test file that sent it, if any, and when it started.
export class RunningCommand {
  public readonly name: string;
  public readonly session: string;
  public readonly file: string | undefined;
  public readonly started: number;

  public constructor(name: string, session: string, file: string | undefined, started: number) {
    this.name = name;
    this.session = session;
    this.file = file;
    this.started = started;
  }
}
