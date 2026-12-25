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
  private isReading: boolean = false;

  public add(measure: () => () => boolean): void {
    this.isReading = true;
    this.waiting.push(measure);
  }

  // A part that reads nothing, such as a message that only marks its parts, lays out no page.
  public addWrite(write: () => boolean): void {
    this.waiting.push(() => write);
  }

  public isReadDue(): boolean {
    return this.isReading;
  }

  public measure(): boolean {
    const measures = this.waiting;
    this.waiting = [];
    this.isReading = false;
    let isRedrawDue = false;
    for (const write of measures.map(t => t()))
      isRedrawDue = write() || isRedrawDue;
    return isRedrawDue;
  }
}
