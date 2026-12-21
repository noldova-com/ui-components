/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// How far a virtual list's drawn rows leave its view bare at the top and at the bottom, in whole pixels, as a frame paints them.
export class BareViewFixture {
  public readonly top: number;
  public readonly bottom: number;

  public constructor(top: number, bottom: number) {
    this.top = top;
    this.bottom = bottom;
  }

  public static of(viewport: HTMLElement): BareViewFixture {
    const view = viewport.getBoundingClientRect();
    const rows = [...viewport.querySelectorAll<HTMLElement>("[data-nol-row]")].map(t => t.getBoundingClientRect()).filter(t => t.height > 0);
    if (rows.length === 0)
      return new BareViewFixture(Math.round(view.height), Math.round(view.height));
    return new BareViewFixture(Math.max(0, Math.round(Math.min(...rows.map(t => t.top)) - view.top)), Math.max(0, Math.round(view.bottom - Math.max(...rows.map(t => t.bottom)))));
  }

  public toString(): string {
    return `${this.top}/${this.bottom}`;
  }
}
