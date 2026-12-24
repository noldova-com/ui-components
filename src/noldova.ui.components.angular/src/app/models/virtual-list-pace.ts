/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualListResources } from "../components/virtual-list/virtual-list.resources.js";
import { VirtualListStep } from "./virtual-list-step.js";

// How fast a reader's scroll goes, by its latest steps the same way, and so how far beyond the view its next step can land.
export class VirtualListPace {
  private steps: readonly VirtualListStep[] = [];
  private lastMoved: number = 0;
  private lastAt: number = 0;
  private lastMilliseconds: number = 0;

  // The pixels a millisecond of the latest steps, or null for a step alone.
  public get speed(): number | null {
    const milliseconds = this.steps.reduce((sum, t) => sum + t.milliseconds, 0);
    return this.steps.length < VirtualListResources.virtualListSpeedSteps || milliseconds === 0 ? null
      : this.steps.reduce((sum, t) => sum + t.distance, 0) / milliseconds;
  }

  // The pixels a millisecond of the latest step alone, or null for one that came at the moment of the step before. A longer wait before it was a rest,
  // which is no part of the step.
  public get latestSpeed(): number | null {
    return this.lastMilliseconds === 0 ? null : Math.abs(this.lastMoved) / Math.min(this.lastMilliseconds, VirtualListResources.virtualListLightRestMilliseconds);
  }

  // Takes a scroll step and the time it came, and gives how far ahead to draw. A long step alone is a jump, whose direction tells nothing of the next;
  // after another step the same way it is a fast scroll, whose next step can take as long as its slowest one did, however long that was.
  public take(moved: number, at: number): number {
    const milliseconds = at - this.lastAt;
    const isGoingOn = Math.sign(moved) === Math.sign(this.lastMoved);
    this.lastMoved = moved;
    this.lastAt = at;
    this.lastMilliseconds = milliseconds;
    this.steps = isGoingOn ? [...this.steps, new VirtualListStep(Math.abs(moved), milliseconds)].slice(-VirtualListResources.virtualListPaceSteps) : [];
    const next = Math.abs(moved) > VirtualListResources.virtualListLongestStep ? 0 : Math.abs(moved);
    return Math.min(VirtualListResources.virtualListFarthestAhead, Math.max(next, this.nextByPace()) * VirtualListResources.virtualListStepsAhead);
  }

  // Forgets the steps once the scroll rested, so the next one starts a new scroll.
  public rest(): void {
    this.steps = [];
    this.lastMoved = 0;
  }

  private nextByPace(): number {
    const milliseconds = this.steps.reduce((sum, t) => sum + t.milliseconds, 0);
    if (milliseconds === 0)
      return 0;
    const distance = this.steps.reduce((sum, t) => sum + t.distance, 0);
    return distance / milliseconds * Math.max(...this.steps.map(t => t.milliseconds));
  }
}
