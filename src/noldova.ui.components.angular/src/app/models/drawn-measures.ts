/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// What the parts drawn in a virtual list's rows still have to measure before the list measures the rows. Each measure reads and returns its write, and
// all of them read before any writes, so the page is laid out once for all the parts a render draws, not once for each. A write tells whether it only
// set what its part's template shows, so that the part has to be drawn again before the list measures its row. A part that isn't laid out has no write
// yet: another part's redraw can show it, so it's read once more after each, and dropped once nothing is drawn again.
export class DrawnMeasures {
  private waiting: (() => (() => boolean) | null)[] = [];
  private isReading: boolean = false;

  public add(measure: () => (() => boolean) | null): void {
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
    const hidden: (() => (() => boolean) | null)[] = [];
    const writes: (() => boolean)[] = [];
    for (const measure of measures) {
      const write = measure();
      if (Object.isNull(write))
        hidden.push(measure);
      else
        writes.push(write);
    }
    for (const write of writes)
      isRedrawDue = write() || isRedrawDue;
    if (isRedrawDue)
      for (const measure of hidden)
        this.add(measure);
    return isRedrawDue;
  }
}
