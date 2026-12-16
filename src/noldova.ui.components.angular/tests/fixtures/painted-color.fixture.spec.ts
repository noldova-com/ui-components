/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { PaintedColorFixture } from "./painted-color.fixture";

describe("PaintedColorFixture", () => {
  afterEach(() => vi.restoreAllMocks());

  it("reads one opaque color as its channels", () => {
    expect(PaintedColorFixture.over("#2b2c2d")).toBe("rgb(43, 44, 45)");
  });

  it("paints each color over the ones before it", () => {
    expect(PaintedColorFixture.over("#ffffff", "rgb(0 0 0 / 40%)")).toBe("rgb(153, 153, 153)");
    expect(PaintedColorFixture.over("rgb(0 0 0 / 40%)", "#ffffff")).toBe("rgb(255, 255, 255)");
  });

  it("says when the canvas has no 2D context", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

    expect(() => PaintedColorFixture.over("#ffffff")).toThrow("The canvas has no 2D context.");
  });
});
