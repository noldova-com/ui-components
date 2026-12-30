/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { Subscription } from "rxjs";

import type { IResizeObservers } from "../interfaces/i-resize-observers.js";
import type { LayerMoves } from "./layer-moves.js";

// Watches elements that stand in one place with an observer of that place's window, and with one of its new window once it has moved.
export class FollowingResizeObserver {
  private readonly targets: Set<Element> = new Set();
  private readonly moves: Subscription | undefined;
  private observer: ResizeObserver;

  public constructor(observers: IResizeObservers, moves: LayerMoves | null, place: Element, callback: ResizeObserverCallback) {
    this.observer = observers.create(callback, place);
    this.moves = moves?.moved.subscribe(moved => {
      if (!moved.contains(place))
        return;
      this.observer.disconnect();
      this.observer = observers.create(callback, place);
      this.targets.forEach(t => this.observer.observe(t));
    });
  }

  public observe(target: Element): void {
    this.targets.add(target);
    this.observer.observe(target);
  }

  public clear(): void {
    this.targets.clear();
    this.observer.disconnect();
  }

  public end(): void {
    this.moves?.unsubscribe();
    this.clear();
  }
}
