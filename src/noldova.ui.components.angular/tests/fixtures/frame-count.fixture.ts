/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Counts the frames the page draws from its start until it stops, so a failure can say how many frames a newly rendered part had been drawn in.
export class FrameCountFixture {
  private count: number = 0;
  private request: number = 0;
  private isCounting: boolean = false;

  public get frames(): number {
    return this.count;
  }

  public start(): void {
    this.stop();
    this.count = 0;
    this.isCounting = true;
    this.ask();
  }

  public stop(): void {
    this.isCounting = false;
    cancelAnimationFrame(this.request);
  }

  private ask(): void {
    this.request = requestAnimationFrame(() => {
      if (!this.isCounting)
        return;
      this.count++;
      this.ask();
    });
  }
}
