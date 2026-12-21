/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// Runs a callback in every frame, from a ResizeObserver: in a frame, observers run in the order they were made, after the frame's animation callbacks.
// A marker it observes changes size every frame, so it runs in each. Made after a component's own observer, it reads what that frame paints.
export class FrameTickerFixture {
  private readonly marker: HTMLElement = document.createElement("div");
  private readonly observer: ResizeObserver;
  private frame: number = 0;
  private isRunning: boolean = true;

  public constructor(tick: () => void) {
    this.marker.style.cssText = "position: fixed; left: 0; top: 0; height: 1px; width: 1px; visibility: hidden;";
    document.body.append(this.marker);
    this.observer = new ResizeObserver(tick);
    this.observer.observe(this.marker);
    requestAnimationFrame(() => this.next());
  }

  public stop(): void {
    this.isRunning = false;
    this.observer.disconnect();
    this.marker.remove();
  }

  private next(): void {
    if (!this.isRunning)
      return;
    this.frame++;
    this.marker.style.width = `${1 + this.frame % 2}px`;
    requestAnimationFrame(() => this.next());
  }
}
