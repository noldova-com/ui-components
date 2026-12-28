/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { IconNames } from "../../src/app/models/icon-names";

describe("The kit's icon font", () => {
  const box = 960;
  const unknown = "indeterminate_question_box";

  function context(): CanvasRenderingContext2D {
    const canvas = document.createElement("canvas");
    canvas.width = box;
    canvas.height = box;
    const drawing = canvas.getContext("2d", { willReadFrequently: true });
    if (drawing === null)
      throw new Error("The browser gives no canvas to measure on.");
    drawing.font = `${box}px "Material Symbols Rounded"`;
    drawing.textBaseline = "alphabetic";
    return drawing;
  }

  function longestSide(name: string): number {
    const ink = context().measureText(name);
    return Math.max(ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight, ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent) * 24 / box;
  }

  function pictureOf(name: string): string {
    const drawing = context();
    drawing.fillText(name, 0, box);
    return drawing.canvas.toDataURL();
  }

  it("draws every name of the kit's list as one icon as wide as its box, whatever the size of its drawing", () => {
    const drawing = context();

    expect(IconNames.all.filter(t => Math.abs(drawing.measureText(t).width - box) > 1)).toEqual([]);
  });

  it("draws a name it doesn't have as an icon, cut to its box, and never as a word", () => {
    expect([pictureOf("zzz_no_such_icon") === pictureOf(unknown), pictureOf("Zzz9") === pictureOf(unknown), pictureOf("close") === pictureOf(unknown)]).toEqual([true, true, false]);
    expect(pictureOf("close_zzz")).toBe(pictureOf("close"));
  });

  it("draws the icons that stood out closer to the others, and a plain mark as before", () => {
    // In the original font these are 23.5, 10.7, 16.2 and 12.7; Linux measures up to 0.7 more than macOS.
    const sizes = [["hub", 18.8], ["play_arrow", 14.95], ["layers", 19.1], ["close", 12.7]] as const;

    expect(sizes.filter(([name, size]) => Math.abs(longestSide(name) - size) >= 1)).toEqual([]);
  });
});
