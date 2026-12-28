/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { userEvent } from "vitest/browser";

import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { PointerFixture } from "../../../../src/testing/services/pointer-fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { TabActionFixture } from "../../../fixtures/tab-action.fixture";

describe("IconButtonComponent's tab action size", () => {
  afterEach(async () => {
    AppearanceFixture.reset();
    await ForcedColorsFixture.resetAsync();
  });

  for (const mode of AppearanceFixture.modes)
    it(`is a tab action's slot across with a tab close's hover fill, size and radius, on the plain glyph in the text's color, in ${mode} mode`, async () => {
      const view = TabActionFixture.render(mode);
      const action = view.button("action");
      const box = action.getBoundingClientRect();
      const glyph = view.element("button.action .nol-icon-button-glyph").getBoundingClientRect();
      await PointerFixture.hoverAsync(view.close(), { isForced: true });
      const closeHover = view.fill(view.close()).backgroundColor;
      await PointerFixture.hoverAsync(action, { isForced: true });
      const actionHover = view.fill(action).backgroundColor;

      expect(action.classList.contains("nol-icon-button-tab-action")).toBe(true);
      AppearanceFixture.expectPixels(box.width, view.slot().width);
      AppearanceFixture.expectPixels(box.height, view.slot().height);
      AppearanceFixture.expectPixels(box.width, AppearanceFixture.measureLook("tab-action-slot"));
      expect([view.fill(action).width, view.fill(action).height, view.fill(action).borderTopLeftRadius])
        .toEqual([view.fill(view.close()).width, view.fill(view.close()).height, view.fill(view.close()).borderTopLeftRadius]);
      AppearanceFixture.expectPixels(Number.parseFloat(view.fill(action).width), AppearanceFixture.measureLook("tab-close"));
      AppearanceFixture.expectPixels(glyph.left + glyph.width / 2, box.left + box.width / 2);
      AppearanceFixture.expectPixels(glyph.top + glyph.height / 2, box.top + box.height / 2);
      AppearanceFixture.expectPixels(glyph.width, AppearanceFixture.measureLook("icon"));
      expect([actionHover, getComputedStyle(action).color]).toEqual([closeHover, AppearanceFixture.readColor(DefaultTheme.theme, mode, "text")]);
      expect(actionHover).not.toBe("rgba(0, 0, 0, 0)");
    });

  it("keeps the plain button's focus outline on its smaller fill, and leaves the filled and overlay looks their own size", async () => {
    const view = TabActionFixture.render();
    view.button("plain").focus();
    await userEvent.tab();

    expect(document.activeElement).toBe(view.button("action"));
    expect([view.fill(view.button("action")).outlineStyle, view.fill(view.button("action")).outlineColor])
      .toEqual(["solid", AppearanceFixture.readColor(DefaultTheme.theme, ThemeMode.Light, "accent")]);
    expect([view.button("filled"), view.button("overlay")].map(t => t.classList.contains("nol-icon-button-tab-action"))).toEqual([false, false]);
    expect([view.fill(view.button("filled")).width, view.fill(view.button("overlay")).width])
      .toEqual([`${AppearanceFixture.measureLook("button-height")}px`, `${AppearanceFixture.measureLook("icon-button")}px`]);
  });

  it("keeps the tab action's size over buttonHeight on a plain button, and leaves an overlay button with both at the button's height", () => {
    const view = TabActionFixture.render();
    const tall = view.button("tall").getBoundingClientRect();

    expect([view.button("tall"), view.button("overlay-tall")].map(t => [t.classList.contains("nol-icon-button-tab-action"), t.classList.contains("nol-icon-button-tall")]))
      .toEqual([[true, false], [false, true]]);
    AppearanceFixture.expectPixels(tall.width, AppearanceFixture.measureLook("tab-action-slot"));
    AppearanceFixture.expectPixels(tall.height, AppearanceFixture.measureLook("tab-action-slot"));
    expect([view.fill(view.button("tall")).width, view.fill(view.button("overlay-tall")).width])
      .toEqual([`${AppearanceFixture.measureLook("tab-close")}px`, `${AppearanceFixture.measureLook("button-height")}px`]);
  });

  for (const theme of AppearanceFixture.themes)
    for (const mode of AppearanceFixture.modes)
      it(`is a compact tab action, 1.25rem across in its target and its fill whatever the theme's tab close, with the tab action's radius and hover, in ${theme.name} ${mode} mode`, async () => {
        const view = TabActionFixture.render(mode, theme);
        const compact = view.button("compact");
        const box = compact.getBoundingClientRect();
        const glyph = view.element("button.compact .nol-icon-button-glyph").getBoundingClientRect();
        await PointerFixture.hoverAsync(view.button("action"), { isForced: true });
        const actionHover = view.fill(view.button("action")).backgroundColor;
        await PointerFixture.hoverAsync(compact, { isForced: true });

        expect([compact.classList.contains("nol-icon-button-tab-action"), compact.classList.contains("nol-icon-button-compact")]).toEqual([true, true]);
        for (const side of [box.width, box.height, Number.parseFloat(view.fill(compact).width), Number.parseFloat(view.fill(compact).height)])
          AppearanceFixture.expectPixels(side, AppearanceFixture.toPixels(1.25));
        expect([view.fill(compact).borderTopLeftRadius, view.fill(compact).backgroundColor])
          .toEqual([view.fill(view.button("action")).borderTopLeftRadius, actionHover]);
        AppearanceFixture.expectPixels(glyph.left + glyph.width / 2, box.left + box.width / 2);
        AppearanceFixture.expectPixels(glyph.top + glyph.height / 2, box.top + box.height / 2);
        AppearanceFixture.expectPixels(glyph.width, AppearanceFixture.measureLook("icon"));
      });

  for (const theme of AppearanceFixture.themes)
    it(`keeps the centres of two compact tab actions a 0.25rem gap apart at least a pointer target apart, so 24px circles on them don't meet, as WCAG 2.5.8's spacing exception asks, in ${theme.name}`, () => {
      const view = TabActionFixture.render(ThemeMode.Light, theme);
      const first = view.button("compact").getBoundingClientRect();
      const next = view.button("compact-next").getBoundingClientRect();
      const apart = Math.hypot(next.left + next.width / 2 - (first.left + first.width / 2), next.top + next.height / 2 - (first.top + first.height / 2));

      expect(first.width < AppearanceFixture.measureLook("pointer-target")).toBe(true);
      expect(apart >= AppearanceFixture.measureLook("pointer-target")).toBe(true);
    });

  it("leaves compact without effect on a plain button that isn't a tab action and on a filled one", () => {
    const view = TabActionFixture.render();
    const plain = view.button("compact-plain").getBoundingClientRect();

    expect([view.button("compact-plain"), view.button("compact-filled")].map(t => t.classList.contains("nol-icon-button-compact"))).toEqual([false, false]);
    AppearanceFixture.expectPixels(plain.width, view.button("plain").getBoundingClientRect().width);
    AppearanceFixture.expectPixels(plain.height, view.button("plain").getBoundingClientRect().height);
    expect(view.fill(view.button("compact-filled")).width).toBe(`${AppearanceFixture.measureLook("button-height")}px`);
  });

  for (const mode of AppearanceFixture.modes)
    it(`draws a tab close's dashed Highlight outline on hover under forced colors, at the same size, in ${mode} mode`, async () => {
      const view = TabActionFixture.render(mode);
      await ForcedColorsFixture.activateAsync();
      await PointerFixture.hoverAsync(view.close(), { isForced: true });
      const closeOutline = [view.fill(view.close()).outlineStyle, view.fill(view.close()).outlineColor];
      await PointerFixture.hoverAsync(view.button("action"), { isForced: true });

      expect([view.fill(view.button("action")).outlineStyle, view.fill(view.button("action")).outlineColor]).toEqual(closeOutline);
      expect(closeOutline).toEqual(["dashed", ForcedColorsFixture.resolve("Highlight")]);
      expect(view.fill(view.button("action")).width).toBe(view.fill(view.close()).width);
      expect(getComputedStyle(view.button("action")).color).toBe(ForcedColorsFixture.resolve("ButtonText"));
    });
});
