/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { MessageLayout } from "../../../../src/app/enums/message-layout";
import { MessageStatus } from "../../../../src/app/enums/message-status";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { MessageFooterEndFixture } from "../../../fixtures/message-footer-end.fixture";
import { RestingOpacityFixture } from "../../../fixtures/resting-opacity.fixture";

describe("MessageFooterEndDirective", () => {
  const middle = MessageFooterEndFixture.middle;
  const holderOf = MessageFooterEndFixture.holderOf;

  beforeEach(() => TestBed.configureTestingModule({ providers: [provideMarkdown()] }));

  afterEach(() => AppearanceFixture.reset());

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      for (const layout of [MessageLayout.Column, MessageLayout.Bubble])
        for (const status of [MessageStatus.Complete, MessageStatus.Streaming])
          it(`puts an item after the time and one at the footer's end, on the time's line, in the ${layout} layout while ${status}, in the ${theme.id} theme in ${mode} mode`, async () => {
            AppearanceFixture.apply(theme, mode);
            const footer = await MessageFooterEndFixture.renderAsync(t => {
              t.layout.set(layout);
              t.status.set(status);
            });
            const box = footer.rect(".nol-message-footer");
            const time = footer.rect(".nol-message-footer time");
            const stats = footer.rect(".stats");
            const stop = footer.rect(".stop");
            const gap = AppearanceFixture.measureLook("space-1");

            expect([footer.childrenOf(".nol-message-footer"), footer.childrenOf(".nol-message-footer-end")])
              .toEqual([["nol-message-actions", "nol-message-time", "nol-message-footer-end"], ["stats", "stop"]]);
            expect([footer.find(".stats").dataset["nolPlacement"], footer.find(".stop").dataset["nolPlacement"]]).toEqual(["AfterTime", "End"]);
            AppearanceFixture.expectPixels(stats.left, time.right + gap);
            AppearanceFixture.expectPixels(stop.right, box.right);
            expect(stop.left).toBeGreaterThanOrEqual(stats.right + gap - 0.5);
            AppearanceFixture.expectPixels(middle(stats), middle(time));
            AppearanceFixture.expectPixels(middle(stop), middle(time));
            if (layout === MessageLayout.Column)
              expect(stop.left - stats.right).toBeGreaterThan(gap * 4);
          });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      for (const layout of [MessageLayout.Column, MessageLayout.Bubble, MessageLayout.Row])
        it(`shows the ${layout} layout's footer while it holds an item at its end, with the pointer away and the focus elsewhere, and hides it again without one, in the ${theme.id} theme in ${mode} mode`, async () => {
          AppearanceFixture.apply(theme, mode);
          const footer = await MessageFooterEndFixture.renderAsync(t => {
            t.layout.set(layout);
            t.status.set(MessageStatus.Streaming);
            t.width.set("24rem");
          });
          const opacities = await footer.restingOpacitiesAsync(layout);
          const stop = footer.rect(".stop");

          expect(opacities).toEqual(["1", "0", "1"]);
          expect(footer.find(holderOf(layout)).contains(footer.find(".stop"))).toBe(true);
          expect(stop.width * stop.height).toBeGreaterThan(0);
        });

  it("shows a footer holding an item at its end in forced colors, and hides one without it, in every layout", async () => {
    AppearanceFixture.apply();
    await ForcedColorsFixture.activateAsync();
    try {
      const seen: string[][] = [];
      for (const layout of [MessageLayout.Column, MessageLayout.Bubble, MessageLayout.Row]) {
        const footer = await MessageFooterEndFixture.renderAsync(t => {
          t.layout.set(layout);
          t.width.set("24rem");
        });
        seen.push(await footer.restingOpacitiesAsync(layout));
        footer.destroy();
      }

      expect(seen).toEqual([["1", "0", "1"], ["1", "0", "1"], ["1", "0", "1"]]);
    } finally {
      await ForcedColorsFixture.resetAsync();
    }
  });

  it("keeps a column's footer as before without footer-end content, and its actions and time where they were with it", async () => {
    const footer = await MessageFooterEndFixture.renderAsync(t => t.ends.set(false));
    const parts = [".nol-message-footer", ".nol-message-copy", ".nol-message-footer time"];
    const before = footer.boxesOf(parts);
    const children = footer.childrenOf(".nol-message-footer");

    await footer.changeAsync(t => t.ends.set(true));
    const shown = footer.boxesOf(parts);
    await footer.changeAsync(t => t.ends.set(false));

    expect([children, footer.maybe(".nol-message-footer-end")]).toEqual([["nol-message-actions", "nol-message-time"], null]);
    expect(shown).toEqual(before);
    expect(footer.boxesOf(parts)).toEqual(before);
  });

  it("keeps a bubble's footer as wide as its actions and time without footer-end content", async () => {
    const footer = await MessageFooterEndFixture.renderAsync(t => {
      t.layout.set(MessageLayout.Bubble);
      t.ends.set(false);
    });
    const box = footer.rect(".nol-message-footer");
    const actions = footer.rect(".nol-message-actions");
    const time = footer.rect(".nol-message-footer time");
    const content = footer.rect(".nol-message-content");

    expect([footer.childrenOf(".nol-message-footer"), footer.maybe(".nol-message-footer-end")]).toEqual([["nol-message-actions", "nol-message-time"], null]);
    AppearanceFixture.expectPixels(box.left, actions.left);
    AppearanceFixture.expectPixels(box.right, time.right);
    AppearanceFixture.expectPixels(box.right, content.right);
  });

  it("keeps its items after the time on one line when the row is narrower than they need", async () => {
    const footer = await MessageFooterEndFixture.renderAsync(t => t.width.set("8rem"));
    const time = footer.rect(".nol-message-footer time");
    const stats = footer.rect(".stats");
    const stop = footer.rect(".stop");

    expect(stats.left).toBeGreaterThanOrEqual(time.right);
    expect(stop.left).toBeGreaterThanOrEqual(stats.right);
    AppearanceFixture.expectPixels(middle(stats), middle(time));
    AppearanceFixture.expectPixels(middle(stop), middle(time));
  });

  it("is reached by Tab after the time and not by the actions' arrow keys", async () => {
    const footer = await MessageFooterEndFixture.renderAsync();
    footer.find(".nol-message-footer time").focus();
    const stops: string[] = [];

    for (let index = 0; index < 2; index++) {
      await userEvent.tab();
      stops.push(footer.nameOf());
    }
    footer.find(".nol-message-copy").focus();
    for (const key of ["{ArrowRight}", "{End}", "{ArrowLeft}"]) {
      await userEvent.keyboard(key);
      stops.push(footer.nameOf());
    }

    expect([stops.slice(0, 2), ["rewind", "nol-message-copy"].includes(stops[2] ?? ""), stops.slice(3)]).toEqual([["stats", "stop"], true, ["nol-message-copy", "rewind"]]);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      for (const status of [MessageStatus.Complete, MessageStatus.Streaming])
        it(`follows Copy in the actions' box at the top end in the row layout while ${status}, and the header keeps clear of the box, in the ${theme.id} theme in ${mode} mode`, async () => {
          AppearanceFixture.apply(theme, mode);
          const footer = await MessageFooterEndFixture.renderAsync(t => {
            t.layout.set(MessageLayout.Row);
            t.status.set(status);
            t.width.set("24rem");
          });
          const gap = AppearanceFixture.measureLook("space-1");
          await DomChangeFixture.untilAsync(() => expect(footer.toolsWidth).not.toBe(""));
          const message = footer.rect("nol-message");
          const tools = footer.rect(".nol-message-tools");
          const copy = footer.rect(".nol-message-copy");
          const stats = footer.rect(".stats");
          const stop = footer.rect(".stop");
          const header = footer.rect(".nol-message-header");
          const author = footer.rect(".nol-message-author");

          expect(footer.childrenOf(".nol-message-tools")).toEqual(["nol-message-actions", "nol-message-footer-end"]);
          AppearanceFixture.expectPixels(stats.left, copy.right + gap);
          AppearanceFixture.expectPixels(stop.left, stats.right + gap);
          AppearanceFixture.expectPixels(stop.right, tools.right);
          AppearanceFixture.expectPixels(tools.right, message.right - AppearanceFixture.measureLook("space-2"));
          AppearanceFixture.expectPixels(tools.top - message.top, gap);
          AppearanceFixture.expectPixels(middle(stats), middle(copy));
          AppearanceFixture.expectPixels(parseFloat(footer.toolsWidth), tools.width);
          AppearanceFixture.expectTruncates(footer.find(".nol-message-author"));
          expect(author.right).toBeLessThanOrEqual(tools.left);
          expect(header.right - parseFloat(getComputedStyle(footer.find(".nol-message-header")).paddingInlineEnd)).toBeLessThanOrEqual(tools.left);
        });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      for (const layout of [MessageLayout.Column, MessageLayout.Row])
        it(`with actionsShown, shows the ${layout} layout's ${holderOf(layout)} at rest, icons muted, text on hover and focus, in ${theme.id} ${mode}`, async () => {
          AppearanceFixture.apply(theme, mode);
          const footer = await MessageFooterEndFixture.renderAsync(t => {
            t.layout.set(layout);
            t.stops.set(false);
          });
          const holder = footer.find(holderOf(layout));
          const glyphs = [footer.find(".rewind .nol-icon-button-glyph"), footer.find(".nol-message-copy .nol-icon-button-glyph")];
          const muted = AppearanceFixture.readColor(theme, mode, "text-muted");
          const text = AppearanceFixture.readColor(theme, mode, "text");
          const park = await AppearanceFixture.parkPointerAsync();
          try {
            const hidden = await RestingOpacityFixture.atAsync(() => holder, "0");
            const hiddenBox = holder.getBoundingClientRect();
            await footer.changeAsync(t => t.actionsShown.set(true));
            const shown = await RestingOpacityFixture.atAsync(() => holder, "1");
            const box = holder.getBoundingClientRect();

            expect([hidden, shown, getComputedStyle(footer.find(".nol-message-actions")).opacity]).toEqual(["0", "1", "1"]);
            expect([box.top, box.left, box.width, box.height]).toEqual([hiddenBox.top, hiddenBox.left, hiddenBox.width, hiddenBox.height]);
            expect(box.width).toBeGreaterThan(0);
            expect(glyphs.map(t => getComputedStyle(t).color)).toEqual([muted, muted]);
          } finally {
            park.remove();
          }
          await userEvent.hover(footer.find(".nol-message-copy"));
          const hovered = glyphs.map(t => getComputedStyle(t).color);
          await userEvent.unhover(footer.find(".nol-message-copy"));
          footer.find(".nol-message-copy").focus();
          await userEvent.keyboard("{Home}");
          const focused = [document.activeElement?.classList.contains("rewind"), ...glyphs.map(t => getComputedStyle(t).color)];

          expect([hovered, focused]).toEqual([[muted, text], [true, text, muted]]);
        });

  it("leaves the row layout's actions and header as before without footer-end content", async () => {
    const footer = await MessageFooterEndFixture.renderAsync(t => {
      t.layout.set(MessageLayout.Row);
      t.ends.set(false);
    });

    expect([footer.maybe(".nol-message-tools"), footer.toolsWidth, footer.find(".nol-message-actions").parentElement?.classList[0]]).toEqual([null, "", "nol-message-main"]);
    await footer.changeAsync(t => t.ends.set(true));
    await DomChangeFixture.untilAsync(() => expect(footer.toolsWidth).not.toBe(""));
    await footer.changeAsync(t => t.ends.set(false));
    expect([footer.maybe(".nol-message-tools"), footer.toolsWidth]).toEqual([null, ""]);
  });
});
