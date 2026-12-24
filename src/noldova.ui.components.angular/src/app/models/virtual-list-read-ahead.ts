/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { signal, type WritableSignal } from "@angular/core";

import "@noldova/context.core";

import { VirtualListResources } from "../components/virtual-list/virtual-list.resources.js";

// How far ahead a list reads its rows, by the speed of its reader's scroll. Within one scroll the distance only grows, so a scroll that slows cancels no
// read it asked for; the next scroll takes its own once its speed is known.
export class VirtualListReadAhead {
  private readonly passed: WritableSignal<number> = signal(0);
  private isGoingOn: boolean = false;

  // The distance in pixels, from the least to the most, where a most below the least gives the least.
  public distance(least: number, most: number): number {
    return Math.max(0, least, Math.min(most, this.passed()));
  }

  // Takes the scroll's speed in pixels a millisecond after a step of it, or null while it tells none, as at its start, after a turn and for a jump.
  public take(speed: number | null): void {
    if (Object.isNull(speed)) {
      this.isGoingOn = false;
      return;
    }
    const passed = speed * VirtualListResources.virtualListReadAheadMilliseconds;
    this.passed.update(t => this.isGoingOn ? Math.max(t, passed) : passed);
    this.isGoingOn = true;
  }

  // Forgets the scroll, as a list that shows another source, whose thumb is dragged or whose view jumps away from the rows it read does.
  public restart(): void {
    this.passed.set(0);
    this.isGoingOn = false;
  }
}
