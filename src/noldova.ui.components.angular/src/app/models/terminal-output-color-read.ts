/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// An extended SGR color as TerminalOutputReader read it: the run's color, or null when the codes name none it can show, and how many
// codes after the 38 or 48 it took, so the reader goes on after them.
export class TerminalOutputColorRead {
  public readonly color: number | null;
  public readonly read: number;

  public constructor(color: number | null, read: number) {
    this.color = color;
    this.read = read;
  }
}
