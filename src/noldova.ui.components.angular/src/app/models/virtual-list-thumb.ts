/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualListThumbResources } from "./virtual-list-thumb.resources.js";

// The scrollbar's thumb from a press in the scrollbar. The browser says neither where its thumb is nor, while the scrollbar is held, where the pointer is,
// so the thumb's place is worked out from the scroll position. A press beside the thumb scrolls by pages, none longer than the view, or jumps once
// to the press; more than one step longer than the view is a drag, as when the thumb jumped under the pointer and is then dragged.
export class VirtualListThumb {
  private readonly track: number;
  private readonly range: number;
  private readonly length: number;
  private readonly canDrag: boolean;
  private hasJumped: boolean = false;
  private isDragged: boolean;

  public constructor(track: number, height: number, top: number, press: number, canDrag: boolean = true) {
    this.track = track;
    // Rows that all fit in the view leave the scrollbar without a thumb.
    this.canDrag = canDrag && height > track;
    this.range = Math.max(1, height - track);
    this.length = Math.min(track, Math.max(VirtualListThumbResources.virtualListThumbLength, track * track / Math.max(1, height)));
    // A press on the track right beside the thumb must not count, so the thumb's ends are taken as worked out: where the browser rounds one the other way,
    // a press on that pixel is a drag only from its second long step.
    const start = this.middleAt(top) - this.length / 2;
    this.isDragged = press >= start && press < start + this.length;
  }

  // Whether the thumb is what the person holds: pressed on it, or dragged since, by a press that can drag it.
  public get isTaken(): boolean {
    return this.canDrag && this.isDragged;
  }

  // Takes a step of the scroll while the scrollbar is held, and says whether the thumb is dragged.
  public move(step: number): boolean {
    if (Math.abs(step) > this.track) {
      this.isDragged ||= this.hasJumped;
      this.hasJumped = true;
    }
    return this.isTaken;
  }

  // The thumb's middle, from the view's top, at a scroll position.
  public middleAt(top: number): number {
    return this.length / 2 + Math.min(1, Math.max(0, top / this.range)) * (this.track - this.length);
  }
}
