/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { page } from "vitest/browser";

import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { CodeBlockHarness } from "../../../fixtures/code-block-harness.fixture";

// A one-line block's line, short enough to fit in a phone's column, and one that scrolls there.
const FITS = "sha256sum Example-0.0.5-linux-x64.deb";
const SCROLLS = "Get-FileHash .\\Example-0.0.5-windows-x64.exe -Algorithm SHA256";

// A classic sideways scrollbar's height, as the kit draws one. The test browser runs headless, where no scrollbar takes
// room, so its block measures none; a classic bar's case sets the measured height on the body as the block would.
const CLASSIC_BAR = 0.375;

describe("CodeBlockComponent", () => {
  const harness = new CodeBlockHarness();
  const { renderAsync, changeAsync, find, body, settledAsync } = harness;
  const windowWidth = window.innerWidth;
  const windowHeight = window.innerHeight;

  beforeEach(harness.configure);

  afterEach(async () => {
    await harness.resetAsync();
    await page.viewport(windowWidth, windowHeight);
  });

  const rem = (value: number): number => AppearanceFixture.toPixels(value);
  const bar = (): number => body().offsetHeight - body().clientHeight;
  const height = (): number => find("nol-code-block").getBoundingClientRect().height;
  const padding = (): number => Number.parseFloat(getComputedStyle(find(".nol-code-block-body > code")).paddingBottom);
  const shape = (): string => JSON.stringify([height(), body().scrollWidth, body().clientWidth, bar(), padding()]);

  async function renderLineAsync(width: number, mode: (typeof AppearanceFixture.modes)[number], code: string): Promise<void> {
    await page.viewport(width, 800);
    AppearanceFixture.apply(DefaultTheme.theme, mode);
    await renderAsync();
    await changeAsync(() => {
      harness.host.width.set("calc(100vw - 2.5rem)");
      harness.host.language.set(null);
      harness.host.code.set(code);
    });
    await settledAsync("the line", shape);
  }

  for (const width of [375, 1280])
    for (const mode of AppearanceFixture.modes)
      it(`is as tall with one line that scrolls as with one that fits, where the scrollbar lies over the code, at ${String(width)} pixels, in ${mode.toLowerCase()} mode`, async () => {
        await renderLineAsync(width, mode, FITS);
        const fits = height();
        const fitsBar = bar();
        await changeAsync(() => harness.host.code.set(SCROLLS));
        await settledAsync("the line that scrolls", shape);

        expect([fitsBar, body().scrollWidth > body().clientWidth, bar()]).toEqual([0, width < 600, 0]);
        AppearanceFixture.expectPixels(padding(), rem(0.875));
        AppearanceFixture.expectPixels(height(), fits);
      });

  for (const mode of AppearanceFixture.modes)
    it(`gives up a classic scrollbar's measured height from its bottom padding, so with the bar's room it is as tall as a block whose line fits, at 375 pixels, in ${mode.toLowerCase()} mode`, async () => {
      await renderLineAsync(375, mode, FITS);
      const fits = height();
      await changeAsync(() => harness.host.code.set(SCROLLS));
      body().style.setProperty("--nol-code-scrollbar-height", `${String(CLASSIC_BAR)}rem`);
      await settledAsync("the line that scrolls over a classic bar", shape);

      expect(body().scrollWidth).toBeGreaterThan(body().clientWidth);
      AppearanceFixture.expectPixels(padding(), rem(0.875 - CLASSIC_BAR));
      AppearanceFixture.expectPixels(height() + rem(CLASSIC_BAR), fits);
    });

  for (const mode of AppearanceFixture.modes)
    it(`gives up the kit's scrollbar size from its bottom padding before it has measured, under a fine pointer, only while its line scrolls, at 375 pixels, in ${mode.toLowerCase()} mode`, async () => {
      await renderLineAsync(375, mode, SCROLLS);
      const block = find("nol-code-block");
      const measured = block.style.getPropertyValue("--nol-code-scrollbar-height");
      block.style.removeProperty("--nol-code-scrollbar-height");
      await settledAsync("the line that scrolls before the block measures", shape);
      const scrolls = padding();
      await changeAsync(() => harness.host.code.set(FITS));
      await settledAsync("the line that fits before the block measures", shape);

      expect([matchMedia("(pointer: fine)").matches, measured, block.style.getPropertyValue("--nol-code-scrollbar-height")]).toEqual([true, "0px", String.empty]);
      expect(body().scrollWidth).toBe(body().clientWidth);
      AppearanceFixture.expectPixels(scrolls, rem(0.875) - AppearanceFixture.measureLook("scrollbar-size"));
      AppearanceFixture.expectPixels(padding(), rem(0.875));
    });
});
