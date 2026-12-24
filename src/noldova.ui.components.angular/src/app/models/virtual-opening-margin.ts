/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type WritableSignal, signal } from "@angular/core";

import { VirtualListResources } from "../components/virtual-list/virtual-list.resources.js";
import type { ITimeSource } from "../interfaces/i-time-source.js";

// Holds back the rows a list that shows its view first draws outside it: none in the first frame, so the rows the reader looks at are painted sooner, then
// one more part of the overscan in each frame, until all are drawn.
export class VirtualOpeningMargin {
  private readonly timeSource: ITimeSource;
  private readonly isOn: () => boolean;
  private readonly filled: () => void;
  private readonly grown: () => void;
  private readonly most: WritableSignal<number> = signal(0);
  private pending: (() => void) | null = null;

  public constructor(timeSource: ITimeSource, isOn: () => boolean, filled: () => void, grown: () => void) {
    this.timeSource = timeSource;
    this.isOn = isOn;
    this.filled = filled;
    this.grown = grown;
  }

  public get isWhole(): boolean {
    return !this.isOn() || this.most() === Number.POSITIVE_INFINITY;
  }

  // The part of a distance outside the view to draw now. On the side of the latest row it holds back no row the list follows from, so a list that opens
  // near its end knows from its first frame whether it follows it.
  public of(distance: number, isLatestSide: boolean): number {
    return this.isOn() ? Math.min(distance, Math.max(this.most(), isLatestSide ? VirtualListResources.virtualListFollowDistance : 0)) : distance;
  }

  // Starts once the rows in view are drawn. A source that opened with all its rows has them all from then on, also when the list is told to show
  // its view first later.
  public start(): void {
    if (!this.isOn())
      this.most.set(Number.POSITIVE_INFINITY);
    else if (Object.isNull(this.pending) && !this.isWhole)
      this.pending = this.timeSource.frame(() => this.grow());
  }

  // Another source opens with its view too.
  public restart(): void {
    this.end();
    this.most.set(0);
  }

  public fill(): void {
    if (this.isWhole)
      return;
    this.end();
    this.most.set(Number.POSITIVE_INFINITY);
    this.filled();
  }

  public end(): void {
    this.pending?.();
    this.pending = null;
  }

  // The rows a step lets through are drawn within its frame, before anything lays out the room they are given.
  private grow(): void {
    this.pending = null;
    if (this.most() + VirtualListResources.virtualListOpeningStep >= VirtualListResources.virtualListOverscan)
      this.fill();
    else
      this.most.update(t => t + VirtualListResources.virtualListOpeningStep);
    this.grown();
    this.start();
  }
}
