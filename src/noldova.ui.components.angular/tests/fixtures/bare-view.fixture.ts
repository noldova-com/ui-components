/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// How far a virtual list's drawn rows leave its view bare, in whole pixels, as a frame paints them: above the first row in the view, in the widest
// stretch between two of its rows, and below the last. Only rows that reach into the view count, so a row the list keeps drawn far outside it, such
// as an options list's row for Tab, can't make a blank view look covered.
export class BareViewFixture {
  public readonly top: number;
  public readonly gap: number;
  public readonly bottom: number;

  public constructor(top: number, gap: number, bottom: number) {
    this.top = top;
    this.gap = gap;
    this.bottom = bottom;
  }

  public static of(viewport: HTMLElement): BareViewFixture {
    const view = viewport.getBoundingClientRect();
    const [first, ...rest] = [...viewport.querySelectorAll<HTMLElement>("[data-nol-row]")].map(t => t.getBoundingClientRect())
      .filter(t => t.height > 0 && t.bottom > view.top && t.top < view.bottom).sort((a, b) => a.top - b.top);
    if (Object.isUndefined(first))
      return new BareViewFixture(Math.round(view.height), 0, Math.round(view.height));
    let reach = first.bottom;
    let gap = 0;
    for (const row of rest) {
      gap = Math.max(gap, row.top - reach);
      reach = Math.max(reach, row.bottom);
    }
    return new BareViewFixture(Math.max(0, Math.round(first.top - view.top)), Math.round(gap), Math.max(0, Math.round(view.bottom - reach)));
  }

  public toString(): string {
    return `${this.top}/${this.gap}/${this.bottom}`;
  }
}
