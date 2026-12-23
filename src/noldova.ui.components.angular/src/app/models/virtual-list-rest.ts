/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualListResources } from "../components/virtual-list/virtual-list.resources.js";
import type { ITimeSource } from "../interfaces/i-time-source.js";

// Tells when the reader's scroll rests: after a time without a step, once a few frames in a row were painted with the view in one place. Time alone tells
// nothing, since one slow frame in the middle of a scroll can take longer than any wait.
export class VirtualListRest {
  private readonly timeSource: ITimeSource;
  private readonly milliseconds: number;
  private readonly isMovedOn: () => boolean;
  private readonly rested: () => void;
  private pending: (() => void) | null = null;

  // `isMovedOn` tells whether the view has moved since the list last heard of it.
  public constructor(timeSource: ITimeSource, milliseconds: number, isMovedOn: () => boolean, rested: () => void) {
    this.timeSource = timeSource;
    this.milliseconds = milliseconds;
    this.isMovedOn = isMovedOn;
    this.rested = rested;
  }

  // Starts the wait, or starts it again.
  public wait(): void {
    this.end();
    this.pending = this.timeSource.after(() => this.watch(VirtualListResources.virtualListRestFrames), this.milliseconds);
  }

  public end(): void {
    this.pending?.();
    this.pending = null;
  }

  private watch(framesLeft: number): void {
    this.pending = null;
    if (this.isMovedOn())
      this.wait();
    else if (framesLeft === 0)
      this.rested();
    else
      this.pending = this.timeSource.frame(() => this.watch(framesLeft - 1));
  }
}
