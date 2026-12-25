/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// What the parts drawn in a virtual list's rows still have to measure before the list measures the rows. Each measure reads and returns its write, and
// all of them read before any writes, so the page is laid out once for all the parts a render draws, not once for each. A write tells whether it only
// set what its part's template shows, so that the part has to be drawn again before the list measures its row.
export class DrawnMeasures {
  private waiting: (() => () => boolean)[] = [];

  public add(measure: () => () => boolean): void {
    this.waiting.push(measure);
  }

  public isDue(): boolean {
    return this.waiting.length > 0;
  }

  public measure(): boolean {
    const measures = this.waiting;
    this.waiting = [];
    let isRedrawDue = false;
    for (const write of measures.map(t => t()))
      isRedrawDue = write() || isRedrawDue;
    return isRedrawDue;
  }
}
