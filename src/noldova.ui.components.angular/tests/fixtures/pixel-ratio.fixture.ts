/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { onTestFinished } from "vitest";
import { cdp } from "vitest/browser";

// A device pixel ratio a test emulates for the page until it finishes. Playwright gives the page its size through the same emulation, so clearing it
// would leave every later spec file in the page at the browser window's own size; the fixture keeps the page's size and puts back the ratio it found.
export class PixelRatioFixture {
  private static found: number | null = null;

  public static async emulateAsync(ratio: number): Promise<void> {
    PixelRatioFixture.found ??= PixelRatioFixture.page().devicePixelRatio;
    onTestFinished(() => PixelRatioFixture.restoreAsync());
    await PixelRatioFixture.sendAsync(ratio);
  }

  public static async restoreAsync(): Promise<void> {
    const found = PixelRatioFixture.found;
    if (Object.isNull(found))
      return;
    PixelRatioFixture.found = null;
    await PixelRatioFixture.sendAsync(found);
  }

  private static async sendAsync(ratio: number): Promise<void> {
    const page = PixelRatioFixture.page();
    await cdp().send("Emulation.setDeviceMetricsOverride", { width: page.innerWidth, height: page.innerHeight, deviceScaleFactor: ratio, mobile: false });
  }

  private static page(): Window {
    return window.top ?? window;
  }
}
