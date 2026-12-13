/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { PixelRatioFixture } from "./pixel-ratio.fixture";

class PageMetrics {
  public readonly width: number;
  public readonly height: number;
  public readonly ratio: number;

  public constructor(page: Window) {
    this.width = page.innerWidth;
    this.height = page.innerHeight;
    this.ratio = page.devicePixelRatio;
  }
}

describe("PixelRatioFixture", () => {
  const read = (): PageMetrics => new PageMetrics(window.top ?? window);

  it("emulates a ratio at the page's own size, and puts back the ratio it found at that size, so no later spec file finds the page at the window's size", async () => {
    const found = read();

    await PixelRatioFixture.emulateAsync(found.ratio === 2 ? 1.5 : 2);
    const emulated = read();
    await PixelRatioFixture.restoreAsync();

    expect([emulated.width, emulated.height, emulated.ratio === found.ratio, read()]).toEqual([found.width, found.height, false, found]);
  });
});
