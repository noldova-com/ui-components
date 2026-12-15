/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// What a list has drawn in its scrolled view: the numbers of its first and last rows, and how much of the view has no row yet.
export class VirtualListDrawnFixture {
  private readonly viewport: HTMLElement;

  public constructor(viewport: HTMLElement) {
    this.viewport = viewport;
  }

  public rows(): string {
    const drawn = this.drawn();
    return `${drawn.at(0)?.getAttribute("data-nol-row")}-${drawn.at(-1)?.getAttribute("data-nol-row")}`;
  }

  // Scrolls as a reader's wheel does, and reads the pixels of the view with no row in it before the list has drawn anything for that step, as a
  // frame the browser paints ahead of the list shows them; `beforeHeard` runs once the view has moved and before the list hears of it.
  public step(distance: number, beforeHeard: () => void = () => undefined): number {
    this.viewport.dispatchEvent(new WheelEvent("wheel"));
    this.viewport.scrollTop += distance;
    beforeHeard();
    const empty = this.empty();
    this.viewport.dispatchEvent(new Event("scroll"));
    return empty;
  }

  private empty(): number {
    const view = this.viewport.getBoundingClientRect();
    return this.drawn().reduce((left, row) => {
      const box = row.getBoundingClientRect();
      return left - Math.max(0, Math.min(box.bottom, view.bottom) - Math.max(box.top, view.top));
    }, view.height);
  }

  private drawn(): readonly HTMLElement[] {
    return [...this.viewport.querySelectorAll<HTMLElement>("[data-nol-row]")];
  }
}
