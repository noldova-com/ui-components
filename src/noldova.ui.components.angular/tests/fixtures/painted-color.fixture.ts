/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

export class PaintedColorFixture {
  // The line color that shows on every surface: the text color at 25%.
  public static get line(): string {
    const probe = document.body.appendChild(document.createElement("span"));
    probe.style.color = "color-mix(in srgb, var(--nol-text) 25%, transparent)";
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }

  // The color a pixel shows once these colors are painted over each other, the first at the bottom, as three whole channels.
  public static over(...colors: readonly string[]): string {
    const context = document.createElement("canvas").getContext("2d");
    if (Object.isNull(context))
      throw new Error("The canvas has no 2D context.");
    for (const color of colors) {
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
    }
    return `rgb(${[...context.getImageData(0, 0, 1, 1).data].slice(0, 3).join(", ")})`;
  }
}
