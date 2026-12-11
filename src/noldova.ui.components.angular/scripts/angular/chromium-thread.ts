/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// One thread of a Chromium process as Linux's /proc shows it at one read: its name, its state's letter (R running, S sleeping, D waiting on the
// disk or the kernel), the kernel function it waits in, or "0" when it waits in none, and the CPU time it has used, in clock ticks.
export class ChromiumThread {
  public readonly id: string;
  public readonly name: string;
  public readonly state: string;
  public readonly wait: string;
  public readonly ticks: number;

  public constructor(id: string, name: string, state: string, wait: string, ticks: number) {
    this.id = id;
    this.name = name;
    this.state = state;
    this.wait = wait;
    this.ticks = ticks;
  }
}
