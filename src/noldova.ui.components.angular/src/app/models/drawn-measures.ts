/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// What the parts drawn in a virtual list's rows still have to measure before the list measures the rows. Each measure reads and returns its write, and
// all of them read before any writes, so the page is laid out once for all the parts a render draws, not once for each.
export class DrawnMeasures {
  private waiting: (() => () => void)[] = [];

  public add(measure: () => () => void): void {
    this.waiting.push(measure);
  }

  public measure(): void {
    const measures = this.waiting;
    this.waiting = [];
    for (const write of measures.map(t => t()))
      write();
  }
}
