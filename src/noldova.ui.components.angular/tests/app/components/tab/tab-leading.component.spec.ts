/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { TabTone } from "../../../../src/app/enums/tab-tone";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { TabMarker } from "../../../../src/app/models/tab-marker";
import { TabStatus } from "../../../../src/app/models/tab-status";
import { TabResources } from "../../../../src/app/components/tab/tab.resources";
import { TooltipFixture } from "../../../../src/testing/models/tooltip-fixture";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { MotionFixture } from "../../../fixtures/motion.fixture";
import { TabLeadingFixture } from "../../../fixtures/tab-leading.fixture";

const picture = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAEklEQVR42mPQz3/9HxkzkC4AAEovKIGTGfmDAAAAAElFTkSuQmCC";
const broken = "data:image/png;base64,AAAA";

describe("TabComponent's leading parts", () => {
  const failed = new TabStatus("error", "Can't reach this page", TabTone.Failed);
  const opened = new TabMarker("subdirectory_arrow_right", "Opened from Plans and pricing");

  beforeEach(() => TestBed.configureTestingModule({ providers: [TooltipFixture.atOnce] }));

  afterEach(async () => {
    (await AppearanceFixture.parkPointerAsync()).remove();
    AppearanceFixture.reset();
    await ForcedColorsFixture.resetAsync();
  });

  for (const mode of AppearanceFixture.modes)
    for (const selected of [false, true])
      it(`draws an image 0.875rem square, rounded 0.1875rem and centred, 0.375rem before the label, keeping the tab's size, ${selected ? "selected" : "not selected"}, in ${mode} mode`, async () => {
        const view = TabLeadingFixture.render(t => {
          t.image.set(picture);
          t.imageGlyph.set("public");
          t.selected.set(selected);
        }, mode);
        await view.loadedAsync();
        const imaged = view.tabs().at(0);
        const plain = view.tabs().at(1);
        const image = view.part(".nol-tab-image").getBoundingClientRect();
        const img = view.part(".nol-tab-image-picture");
        const label = view.part(".nol-tab-label");
        const pill = view.part(".nol-tab-pill");

        expect([image.width, image.height]).toEqual([TabLeadingFixture.pixels(0.875), TabLeadingFixture.pixels(0.875)]);
        expect([img.getBoundingClientRect().width, getComputedStyle(img).borderTopLeftRadius, getComputedStyle(img).objectFit])
          .toEqual([TabLeadingFixture.pixels(0.875), `${TabLeadingFixture.pixels(0.1875)}px`, "contain"]);
        AppearanceFixture.expectPixels(label.getBoundingClientRect().left - image.right, TabLeadingFixture.pixels(0.375));
        AppearanceFixture.expectPixels(image.left - pill.getBoundingClientRect().left, Number.parseFloat(getComputedStyle(pill).paddingLeft));
        AppearanceFixture.expectPixels(TabLeadingFixture.middle(view.part(".nol-tab-image")), TabLeadingFixture.middle(label));
        expect([imaged?.getBoundingClientRect().height, pill.getBoundingClientRect().height])
          .toEqual([plain?.getBoundingClientRect().height, TabLeadingFixture.pixels(1.5)]);
        expect([TabLeadingFixture.isShown(img), TabLeadingFixture.isShown(view.part(".nol-tab-image-glyph"))]).toEqual([true, false]);
      });

  it("shows the image's glyph at 0.875rem in the icon color while there is no image, while it loads and after it fails, and the image once it loads", async () => {
    const view = TabLeadingFixture.render(t => t.imageGlyph.set("public"));
    const glyph = view.part(".nol-tab-image-glyph");
    const withoutImage = [glyph.textContent, TabLeadingFixture.isShown(glyph), view.maybe(".nol-tab-image-picture"), getComputedStyle(glyph).fontSize,
      glyph.getBoundingClientRect().width, getComputedStyle(glyph).color];
    view.update(() => view.host.image.set(broken));
    const whileLoading = TabLeadingFixture.isShown(view.part(".nol-tab-image-glyph"));
    await DomChangeFixture.untilAsync(() => expect(DomFixture.oneOf(view.tab(), ".nol-tab-image-picture", HTMLImageElement).complete).toBe(true));
    view.fixture.detectChanges();
    const afterFailing = [TabLeadingFixture.isShown(view.part(".nol-tab-image-glyph")), TabLeadingFixture.isShown(view.part(".nol-tab-image-picture"))];
    view.update(() => view.host.image.set(picture));
    await view.loadedAsync();
    const loaded = [TabLeadingFixture.isShown(view.part(".nol-tab-image-glyph")), TabLeadingFixture.isShown(view.part(".nol-tab-image-picture"))];
    view.update(() => view.host.image.set(broken));
    const nextLoading = view.part(".nol-tab-image").classList.contains("nol-tab-image-loaded");

    expect(withoutImage)
      .toEqual(["public", true, null, `${TabLeadingFixture.pixels(0.875)}px`, TabLeadingFixture.pixels(0.875),
        TabLeadingFixture.color(ThemeMode.Light, "icon-color")]);
    expect([whileLoading, afterFailing, loaded, nextLoading]).toEqual([true, [true, false], [false, true], false]);
  });

  it("shows the kit's glyph in the place of an image given without one, while it loads and after it fails", async () => {
    const view = TabLeadingFixture.render(t => t.image.set(broken));
    const whileLoading = [view.part(".nol-tab-image-glyph").textContent, TabLeadingFixture.isShown(view.part(".nol-tab-image-glyph")),
      view.part(".nol-tab-image").getBoundingClientRect().width];
    await DomChangeFixture.untilAsync(() => expect(DomFixture.oneOf(view.tab(), ".nol-tab-image-picture", HTMLImageElement).complete).toBe(true));
    view.fixture.detectChanges();
    const afterFailing = [TabLeadingFixture.isShown(view.part(".nol-tab-image-glyph")), TabLeadingFixture.isShown(view.part(".nol-tab-image-picture"))];
    view.update(() => view.host.image.set(picture));
    await view.loadedAsync();

    expect(whileLoading).toEqual([TabResources.tabImageGlyph, true, TabLeadingFixture.pixels(0.875)]);
    expect([afterFailing, TabLeadingFixture.isShown(view.part(".nol-tab-image-glyph")), TabLeadingFixture.isShown(view.part(".nol-tab-image-picture"))])
      .toEqual([[true, false], false, true]);
  });

  it("draws the leading parts in place of the icon, and today's tab, its icon 0.25rem before the label, when none is set", () => {
    const view = TabLeadingFixture.render(t => t.icon.set("description"));
    const icon = view.part(".nol-tab-icon").getBoundingClientRect();
    const plain = [view.maybe(".nol-tab-leading"), view.maybe(".nol-tab-marker"), view.tab().classList.contains("nol-tab-underlined"),
      getComputedStyle(view.part(".nol-tab-pill")).boxShadow];
    AppearanceFixture.expectPixels(view.part(".nol-tab-label").getBoundingClientRect().left - icon.right, TabLeadingFixture.pixels(0.25));
    view.update(() => view.host.imageGlyph.set("public"));

    expect(plain).toEqual([null, null, false, "none"]);
    expect([view.maybe(".nol-tab-icon"), view.part(".nol-tab-image-glyph").textContent]).toEqual([null, "public"]);
  });

  for (const mode of AppearanceFixture.modes)
    it(`draws a status glyph 0.875rem in its tone's color in place of the image, 0.375rem before the label, and names its meaning, in ${mode} mode`, () => {
      const view = TabLeadingFixture.render(t => {
        t.image.set(picture);
        t.imageGlyph.set("public");
        t.status.set(failed);
      }, mode);
      const status = view.part(".nol-tab-status");
      const box = status.getBoundingClientRect();
      const glyph = status.textContent;
      const failedColor = getComputedStyle(status).color;
      view.update(() => view.host.status.set(new TabStatus("check_circle", "Loaded", TabTone.Ok)));
      const okColor = getComputedStyle(view.part(".nol-tab-status")).color;
      view.update(() => view.host.status.set(new TabStatus("block", "Blocked")));
      const neutralColor = getComputedStyle(view.part(".nol-tab-status")).color;

      expect([glyph, box.width, box.height, getComputedStyle(status).fontSize, view.maybe(".nol-tab-image")])
        .toEqual(["error", TabLeadingFixture.pixels(0.875), TabLeadingFixture.pixels(0.875), `${TabLeadingFixture.pixels(0.875)}px`, null]);
      AppearanceFixture.expectPixels(view.part(".nol-tab-label").getBoundingClientRect().left - box.right, TabLeadingFixture.pixels(0.375));
      AppearanceFixture.expectPixels(TabLeadingFixture.middle(status), TabLeadingFixture.middle(view.part(".nol-tab-label")));
      expect([failedColor, okColor, neutralColor])
        .toEqual([TabLeadingFixture.color(mode, "status-failed"), TabLeadingFixture.color(mode, "status-ok"), getComputedStyle(view.tab()).color]);
      expect(view.tab().getAttribute("aria-label")).toBe("Plans and pricing, Blocked");
    });

  it("shows a working tab's spinner first in the icon's 1rem box, its ring 0.75rem and centred with a 1.5px stroke, and keeps Close at the end, when asked", () => {
    const view = TabLeadingFixture.render(t => {
      t.image.set(picture);
      t.imageGlyph.set("public");
      t.working.set(true);
      t.leadingSpinner.set(true);
      t.selected.set(true);
    });
    const spinner = view.part(".nol-tab-leading-spinner");
    const ring = DomFixture.one(spinner, ".nol-spinner-ring");
    const box = spinner.getBoundingClientRect();
    const close = view.part(".nol-tab-close");
    const stroke = document.body.appendChild(document.createElement("div"));
    stroke.style.borderTop = "1.5px solid";
    const strokeWidth = getComputedStyle(stroke).borderTopWidth;
    stroke.remove();

    const circle = ring.getBoundingClientRect();

    expect([box.width, box.height, circle.width, circle.height, getComputedStyle(ring).borderTopWidth])
      .toEqual([TabLeadingFixture.pixels(1), TabLeadingFixture.pixels(1), TabLeadingFixture.pixels(0.75), TabLeadingFixture.pixels(0.75), strokeWidth]);
    AppearanceFixture.expectPixels(circle.left + circle.width / 2, box.left + box.width / 2);
    AppearanceFixture.expectPixels(TabLeadingFixture.middle(ring), TabLeadingFixture.middle(spinner));
    AppearanceFixture.expectPixels(view.part(".nol-tab-label").getBoundingClientRect().left - box.right, TabLeadingFixture.pixels(0.25));
    AppearanceFixture.expectPixels(TabLeadingFixture.middle(spinner), TabLeadingFixture.middle(view.part(".nol-tab-label")));
    expect([view.maybe(".nol-tab-image"), view.maybe(".nol-tab-action .nol-tab-spinner"), TabLeadingFixture.isShown(close),
      view.tab().getAttribute("aria-busy")]).toEqual([null, null, true, "true"]);
  });

  for (const mode of AppearanceFixture.modes)
    for (const forced of [false, true])
      it(`keeps the label's left edge in place when a working tab's leading spinner stands in for its icon, ${forced ? "under forced colors" : "with no forced colors"}, in ${mode} mode`, async () => {
        if (forced)
          await ForcedColorsFixture.activateAsync();
        const view = TabLeadingFixture.render(t => t.icon.set("description"), mode);
        const icon = view.part(".nol-tab-icon").getBoundingClientRect();
        const iconLabel = view.part(".nol-tab-label").getBoundingClientRect().left;
        view.update(() => {
          view.host.working.set(true);
          view.host.leadingSpinner.set(true);
        });
        const spinner = view.part(".nol-tab-leading-spinner").getBoundingClientRect();

        expect([view.maybe(".nol-tab-icon"), icon.width, spinner.width]).toEqual([null, TabLeadingFixture.pixels(1), TabLeadingFixture.pixels(1)]);
        AppearanceFixture.expectPixels(spinner.left, icon.left);
        AppearanceFixture.expectPixels(view.part(".nol-tab-label").getBoundingClientRect().left, iconLabel);
      });

  it("leaves no action slot for a tab that can't close and shows its spinner first", () => {
    const view = TabLeadingFixture.render(t => {
      t.working.set(true);
      t.leadingSpinner.set(true);
      t.closable.set(false);
    });
    const label = view.part(".nol-tab-label").getBoundingClientRect();
    const pill = view.part(".nol-tab-pill");

    expect([view.maybe(".nol-tab-action"), view.maybe(".nol-tab-leading-spinner") !== null]).toEqual([null, true]);
    AppearanceFixture.expectPixels(pill.getBoundingClientRect().right - label.right, Number.parseFloat(getComputedStyle(pill).paddingRight));
  });

  it("keeps the spinner at the end when not asked, and the waiting hand over a leading spinner", () => {
    const view = TabLeadingFixture.render(t => {
      t.imageGlyph.set("public");
      t.working.set(true);
    });
    const atEnd = [view.maybe(".nol-tab-action .nol-tab-spinner") !== null, view.maybe(".nol-tab-leading-spinner"),
      getComputedStyle(DomFixture.one(view.part(".nol-tab-action"), ".nol-spinner-ring")).borderTopWidth];
    view.update(() => view.host.leadingSpinner.set(true));
    const leading = view.maybe(".nol-tab-leading-spinner") !== null;
    view.update(() => view.host.waiting.set(true));
    const waiting = [view.maybe(".nol-tab-leading-spinner"), view.maybe(".nol-tab-waiting-glyph") !== null, view.part(".nol-tab-image-glyph").textContent];
    view.update(() => {
      view.host.waiting.set(false);
      view.host.working.set(false);
    });

    expect(atEnd).toEqual([true, null, "2px"]);
    expect([leading, waiting, view.maybe(".nol-tab-leading-spinner"), view.maybe(".nol-tab-spinner")]).toEqual([true, [null, true, "public"], null, null]);
  });

  for (const mode of AppearanceFixture.modes)
    it(`draws a marker 0.875rem in the accent color before the image, 0.375rem apart, with its tooltip, and names it, in ${mode} mode`, async () => {
      const view = TabLeadingFixture.render(t => {
        t.image.set(picture);
        t.imageGlyph.set("public");
        t.marker.set(opened);
        t.badge.set("3 unread");
      }, mode);
      const marker = view.part(".nol-tab-marker");
      const box = marker.getBoundingClientRect();
      const image = view.part(".nol-tab-image").getBoundingClientRect();
      await userEvent.hover(marker);
      await DomChangeFixture.untilAsync(() => expect(document.querySelector(".cdk-overlay-container nol-tooltip")).not.toBeNull());

      expect([marker.textContent, box.width, box.height, getComputedStyle(marker).fontSize, getComputedStyle(marker).color, marker.getAttribute("aria-hidden")])
        .toEqual(["subdirectory_arrow_right", TabLeadingFixture.pixels(0.875), TabLeadingFixture.pixels(0.875), `${TabLeadingFixture.pixels(0.875)}px`,
          TabLeadingFixture.color(mode, "accent"), "true"]);
      AppearanceFixture.expectPixels(image.left - box.right, TabLeadingFixture.pixels(0.375));
      AppearanceFixture.expectPixels(TabLeadingFixture.middle(marker), TabLeadingFixture.middle(view.part(".nol-tab-label")));
      expect([document.querySelector(".cdk-overlay-container nol-tooltip")?.textContent?.trim(), view.tab().getAttribute("aria-label")])
        .toEqual(["Opened from Plans and pricing", "Plans and pricing, Opened from Plans and pricing, 3 unread"]);
    });

  for (const mode of AppearanceFixture.modes)
    for (const selected of [false, true])
      it(`draws the underline as a 2px accent line inside the pill's bottom edge and names it, ${selected ? "selected" : "not selected"}, in ${mode} mode`, () => {
        const view = TabLeadingFixture.render(t => {
          t.underline.set("A teammate is using this page");
          t.selected.set(selected);
        }, mode);
        const look = document.body.appendChild(document.createElement("div"));
        look.style.boxShadow = `inset 0 -${TabLeadingFixture.pixels(0.125)}px 0 ${TabLeadingFixture.color(mode, "accent")}`;
        const expected = getComputedStyle(look).boxShadow;
        look.remove();

        expect([getComputedStyle(view.part(".nol-tab-pill")).boxShadow, view.tab().getAttribute("aria-label")])
          .toEqual([expected, "Plans and pricing, A teammate is using this page"]);
      });

  it("names a tab with every part in order: the title, the status, the marker, the underline, the badge, then the wait", () => {
    const view = TabLeadingFixture.render(t => {
      t.status.set(failed);
      t.badge.set("3 unread");
      t.marker.set(opened);
      t.underline.set("A teammate is using this page");
      t.waiting.set(true);
    });

    expect(view.tab().getAttribute("aria-label"))
      .toBe("Plans and pricing, Can't reach this page, Opened from Plans and pricing, A teammate is using this page, 3 unread, waiting for your answer");
  });

  for (const selected of [false, true])
    it(`draws the glyph in the image's place, the marker and the status in the text color, and the underline in a system color under forced colors, ${selected ? "selected" : "not selected"}`, async () => {
      await ForcedColorsFixture.activateAsync();
      const view = TabLeadingFixture.render(t => {
        t.image.set(picture);
        t.imageGlyph.set("public");
        t.marker.set(opened);
        t.underline.set("A teammate is using this page");
        t.selected.set(selected);
      });
      await view.loadedAsync();
      const text = getComputedStyle(view.part(".nol-tab-pill")).color;
      const shown = [TabLeadingFixture.isShown(view.part(".nol-tab-image-glyph")), TabLeadingFixture.isShown(view.part(".nol-tab-image-picture")),
        getComputedStyle(view.part(".nol-tab-marker")).color];
      const line = getComputedStyle(view.part(".nol-tab-pill"), "::after");
      const pill = view.part(".nol-tab-pill").getBoundingClientRect();
      view.update(() => view.host.status.set(failed));

      expect(shown).toEqual([true, false, text]);
      expect([line.height, line.backgroundColor, Number.parseFloat(line.bottom)])
        .toEqual([`${TabLeadingFixture.pixels(0.125)}px`, ForcedColorsFixture.resolve(selected ? "HighlightText" : "Highlight"), 0]);
      expect(pill.height).toBe(TabLeadingFixture.pixels(1.5));
      expect(getComputedStyle(view.part(".nol-tab-status")).color).toBe(text);
    });

  for (const mode of AppearanceFixture.modes)
    for (const [slot, leading] of [["first", true], ["in the action slot", false]] as const)
      it(`draws a working tab's spinner ${slot} with its arc and ring in HighlightText on the selected Highlight fill, and a Highlight arc over a GrayText ring when not selected, under forced colors in ${mode} mode`, async () => {
        const view = TabLeadingFixture.render(t => {
          t.closable.set(false);
          t.working.set(true);
          t.leadingSpinner.set(leading);
        }, mode);
        await ForcedColorsFixture.activateAsync();
        const unselected = [view.spinnerRing(leading).borderTopColor, view.spinnerRing(leading).borderBottomColor];
        view.update(() => view.host.selected.set(true));
        const fill = getComputedStyle(view.part(".nol-tab-pill")).backgroundColor;

        expect([unselected, [view.spinnerRing(leading).borderTopColor, view.spinnerRing(leading).borderBottomColor], fill])
          .toEqual([[ForcedColorsFixture.resolve("Highlight"), ForcedColorsFixture.resolve("GrayText")],
            [ForcedColorsFixture.resolve("HighlightText"), ForcedColorsFixture.resolve("HighlightText")], ForcedColorsFixture.resolve("Highlight")]);
        expect(view.spinnerRing(leading).borderTopColor).not.toBe(fill);
      });

  for (const mode of AppearanceFixture.modes)
    it(`draws a working tab's still half ring with both arc sides and its track in HighlightText on the selected Highlight fill, and its arc sides in Highlight over a GrayText track when not selected, under forced colors and reduced motion in ${mode} mode`, async () => {
      const view = TabLeadingFixture.render(t => {
        t.closable.set(false);
        t.working.set(true);
        t.leadingSpinner.set(true);
      }, mode);
      await MotionFixture.reduceForTestAsync();
      await ForcedColorsFixture.activateAsync();
      const unselected = view.spinnerSides();
      view.update(() => view.host.selected.set(true));
      const highlight = ForcedColorsFixture.resolve("Highlight");
      const text = ForcedColorsFixture.resolve("HighlightText");
      const gray = ForcedColorsFixture.resolve("GrayText");

      expect([unselected, view.spinnerSides(), getComputedStyle(view.part(".nol-tab-pill")).backgroundColor])
        .toEqual([["none", highlight, highlight, gray, gray], ["none", text, text, text, text], highlight]);
    });

  for (const mode of AppearanceFixture.modes)
    it(`draws the work dot first in the icon's 1rem box, 0.5rem, centred and pulsing in the ok color while working, still in the warning color while waiting, in place of the spinner and the hand, keeping the title in place and Close at the end, in ${mode} mode`, () => {
      const view = TabLeadingFixture.render(t => {
        t.icon.set("description");
        t.selected.set(true);
      }, mode);
      const icon = view.part(".nol-tab-icon").getBoundingClientRect();
      const iconLabel = view.part(".nol-tab-label").getBoundingClientRect().left;
      view.update(() => {
        view.host.working.set(true);
        view.host.leadingSpinner.set(true);
        view.host.workDot.set(true);
      });
      const dot = view.part(".nol-tab-leading.nol-tab-work-dot");
      const box = dot.getBoundingClientRect();
      const circle = getComputedStyle(dot, "::before");
      const working = [box.width, box.height, circle.width, circle.height, circle.borderTopLeftRadius, getComputedStyle(dot).color, circle.animationName,
        view.maybe(".nol-tab-icon"), view.maybe("nol-spinner"), TabLeadingFixture.isShown(view.part(".nol-tab-close")), view.tab().getAttribute("aria-busy"),
        view.tab().classList.contains("nol-tab-working")];
      AppearanceFixture.expectPixels(box.left, icon.left);
      AppearanceFixture.expectPixels(view.part(".nol-tab-label").getBoundingClientRect().left, iconLabel);
      AppearanceFixture.expectPixels(TabLeadingFixture.middle(dot), TabLeadingFixture.middle(view.part(".nol-tab-label")));
      view.update(() => view.host.waiting.set(true));
      const still = getComputedStyle(view.part(".nol-tab-leading.nol-tab-work-dot"), "::before");
      const waiting = [getComputedStyle(view.part(".nol-tab-leading.nol-tab-work-dot")).color, still.animationName, view.maybe(".nol-tab-waiting-glyph"),
        view.maybe(".nol-tab-action .nol-tab-work-dot"),
        TabLeadingFixture.isShown(view.part(".nol-tab-close")), view.tab().getAttribute("aria-busy"), view.tab().getAttribute("aria-label")];
      view.update(() => {
        view.host.waiting.set(false);
        view.host.working.set(false);
      });

      expect(working).toEqual([TabLeadingFixture.pixels(1), TabLeadingFixture.pixels(1), `${TabLeadingFixture.pixels(0.5)}px`,
        `${TabLeadingFixture.pixels(0.5)}px`, "50%",TabLeadingFixture.color(mode, "status-ok"),"nol-motion-pulse", null, null, true, "true", false]);
      expect(waiting).toEqual([TabLeadingFixture.color(mode, "warning"), "none", null, null, true, null, "Plans and pricing, waiting for your answer"]);
      expect([view.maybe(".nol-tab-work-dot"), view.part(".nol-tab-icon").textContent]).toEqual([null, "description"]);
    });

  it("draws the work dot in the action slot without a leading spinner, in place of the spinner and the hand, with Close taking its place on hover", () => {
    const view = TabLeadingFixture.render(t => {
      t.working.set(true);
      t.workDot.set(true);
    });
    const working = [view.part(".nol-tab-action .nol-tab-work-dot").classList.contains("nol-tab-work-dot-waiting"), view.maybe("nol-spinner"),
      view.maybe(".nol-tab-leading"), TabLeadingFixture.isShown(view.part(".nol-tab-close")),
      TabLeadingFixture.isShown(view.part(".nol-tab-action .nol-tab-work-dot"))];
    view.update(() => view.host.waiting.set(true));
    const waiting = [view.part(".nol-tab-action .nol-tab-work-dot").classList.contains("nol-tab-work-dot-waiting"), view.maybe(".nol-tab-waiting-glyph"),
      TabLeadingFixture.isShown(view.part(".nol-tab-close"))];
    view.tab().setAttribute("data-nol-state", "Hover");
    const hovered = [TabLeadingFixture.isShown(view.part(".nol-tab-action .nol-tab-work-dot")), TabLeadingFixture.isShown(view.part(".nol-tab-close"))];
    view.tab().removeAttribute("data-nol-state");
    view.update(() => view.host.closable.set(false));

    expect([working, waiting, hovered]).toEqual([[false, null, null, false, true], [true, null, false], [false, true]]);
    expect(TabLeadingFixture.isShown(view.part(".nol-tab-action .nol-tab-work-dot"))).toBe(true);
  });

  for (const mode of AppearanceFixture.modes)
    for (const selected of [false, true])
      for (const waiting of [false, true])
        it(`draws the work dot in the text color, still under reduced motion, under forced colors, ${waiting ? "waiting" : "working"}, ${selected ? "selected" : "not selected"}, in ${mode} mode`, async () => {
          const view = TabLeadingFixture.render(t => {
            t.working.set(true);
            t.waiting.set(waiting);
            t.leadingSpinner.set(true);
            t.workDot.set(true);
            t.selected.set(selected);
          }, mode);
          await MotionFixture.reduceForTestAsync();
          await ForcedColorsFixture.activateAsync();
          const dot = view.part(".nol-tab-work-dot");
          const circle = getComputedStyle(dot, "::before");

          expect([dot.classList.contains("nol-tab-work-dot-waiting"), circle.borderTopColor, circle.animationName])
            .toEqual([waiting, getComputedStyle(view.part(".nol-tab-pill")).color, "none"]);
        });

  for (const mode of AppearanceFixture.modes)
    for (const working of [false, true])
      it(`draws a note's dot exactly where the working and the waiting dots stand, in the accent color, at least 3:1 on every tab, ${working ? "pulsing while working" : "still at rest"}, and names the note, in ${mode} mode`, () => {
        const view = TabLeadingFixture.render(t => {
          t.icon.set("description");
          t.leadingSpinner.set(true);
          t.workDot.set(true);
          t.working.set(true);
        }, mode);
        const places = [view.dotPlace()];
        view.update(() => view.host.waiting.set(true));
        places.push(view.dotPlace());
        view.update(() => {
          view.host.waiting.set(false);
          view.host.working.set(working);
          view.host.note.set("for you, no rush");
        });
        places.push(view.dotPlace());
        const dot = view.part(".nol-tab-leading.nol-tab-work-dot");
        const circle = getComputedStyle(dot, "::before");
        const contrasts = ["window", "panel", "hover", "selected"].map(t => AppearanceFixture.contrast(circle.borderTopColor, TabLeadingFixture.color(mode, t)));

        expect([places[1], places[2]]).toEqual([places[0], places[0]]);
        expect([circle.borderTopColor, circle.animationName, circle.width, contrasts.every(t => t >= 3)])
          .toEqual([TabLeadingFixture.color(mode, "accent"), working ? "nol-motion-pulse" : "none", `${TabLeadingFixture.pixels(0.5)}px`, true]);
        expect([view.tab().getAttribute("aria-label"), view.tab().getAttribute("aria-busy"), view.maybe(".nol-tab-icon"), TabLeadingFixture.isShown(view.part(".nol-tab-action"))])
          .toEqual(["Plans and pricing, for you, no rush", working ? "true" : null, null, true]);
      });

  for (const workDot of [false, true])
    it(`shows the waiting look and text in place of a note while it waits, and the note again afterwards, ${workDot ? "with" : "without"} a work dot`, () => {
      const view = TabLeadingFixture.render(t => {
        t.leadingSpinner.set(true);
        t.workDot.set(workDot);
        t.note.set("for you, no rush");
        t.waiting.set(true);
      });
      const waiting = [view.tab().getAttribute("aria-label"), view.maybe(".nol-tab-work-dot-noted"), Object.isNull(view.maybe(".nol-tab-waiting-glyph")),
        Object.isNull(view.maybe(".nol-tab-work-dot-waiting"))];
      view.update(() => view.host.waiting.set(false));

      expect(waiting).toEqual(["Plans and pricing, waiting for your answer", null, workDot, !workDot]);
      expect([view.tab().getAttribute("aria-label"), view.part(".nol-tab-leading").classList.contains("nol-tab-work-dot-noted")])
        .toEqual(["Plans and pricing, for you, no rush", true]);
    });

  for (const working of [false, true])
    it(`draws a note's dot in the action slot without a leading spinner, ${working ? "working" : "at rest"}, also selected, with Close taking its place on hover, and keeps it when it can't close`, () => {
      const view = TabLeadingFixture.render(t => {
        t.working.set(working);
        t.note.set("for you, no rush");
        t.selected.set(true);
      });
      const dot = ".nol-tab-action > .nol-tab-work-dot-noted";
      const atRest = [TabLeadingFixture.isShown(view.part(dot)), TabLeadingFixture.isShown(view.part(".nol-tab-close")), view.maybe("nol-spinner"), view.maybe(".nol-tab-leading")];
      const animation = getComputedStyle(view.part(dot), "::before").animationName;
      view.tab().setAttribute("data-nol-state", "Hover");
      const hovered = [TabLeadingFixture.isShown(view.part(dot)), TabLeadingFixture.isShown(view.part(".nol-tab-close"))];
      view.update(() => view.host.closable.set(false));

      expect([atRest, animation, hovered]).toEqual([[true, false, null, null], working ? "nol-motion-pulse" : "none", [false, true]]);
      expect([TabLeadingFixture.isShown(view.part(dot)), view.maybe(".nol-tab-close")]).toEqual([true, null]);
    });

  for (const mode of AppearanceFixture.modes)
    for (const selected of [false, true])
      it(`draws a working note's dot in the text color, still under reduced motion, under forced colors, ${selected ? "selected" : "not selected"}, in ${mode} mode`, async () => {
        const view = TabLeadingFixture.render(t => {
          t.working.set(true);
          t.leadingSpinner.set(true);
          t.note.set("for you, no rush");
          t.selected.set(selected);
        }, mode);
        await MotionFixture.reduceForTestAsync();
        await ForcedColorsFixture.activateAsync();
        const circle = getComputedStyle(view.part(".nol-tab-work-dot-noted"), "::before");

        expect([circle.borderTopColor, circle.animationName]).toEqual([getComputedStyle(view.part(".nol-tab-pill")).color, "none"]);
      });

  for (const mode of AppearanceFixture.modes)
    for (const selected of [false, true])
      it(`draws a dimmed tab's icon and title at 60 %, with every part in its place, and leaves its marker, badge and close button, ${selected ? "selected" : "not selected"}, in ${mode} mode`, () => {
        const view = TabLeadingFixture.render(t => {
          t.icon.set("description");
          t.selected.set(selected);
          t.badge.set("3 unread");
          t.marker.set(new TabMarker("group_add", "Shared"));
        }, mode);
        const parts = [".nol-tab-icon", ".nol-tab-label", ".nol-tab-marker", ".nol-tab-badge", ".nol-tab-close"];
        const places = (): readonly (readonly number[])[] => parts.map(t => view.part(t).getBoundingClientRect()).map(t => [t.left, t.top, t.width, t.height]);
        const strengths = (): readonly string[] => parts.map(t => getComputedStyle(view.part(t)).opacity);
        const before = [places(), strengths()];
        view.update(() => view.host.dimmed.set("asleep"));

        expect([places(), strengths()]).toEqual([before[0], ["0.6", "0.6", "1", "1", "1"]]);
        expect(before[1]).toEqual(["1", "1", "1", "1", "1"]);
        expect(view.tab().getAttribute("aria-label")).toBe("Plans and pricing, asleep, Shared, 3 unread");
      });

  it("draws a dimmed tab's image and its status glyph at 60 %, and names why it is dimmed before the status", () => {
    const view = TabLeadingFixture.render(t => {
      t.imageGlyph.set("public");
      t.dimmed.set("asleep");
    });
    const image = getComputedStyle(view.part(".nol-tab-image")).opacity;
    view.update(() => view.host.status.set(new TabStatus("error", "Can't reach this page")));

    expect([image, getComputedStyle(view.part(".nol-tab-status")).opacity]).toEqual(["0.6", "0.6"]);
    expect(view.tab().getAttribute("aria-label")).toBe("Plans and pricing, asleep, Can't reach this page");
  });

  for (const mode of AppearanceFixture.modes)
    for (const selected of [false, true])
      it(`draws a dimmed tab's icon and title at full strength under forced colors, ${selected ? "in the selected tab's own color" : "in GrayText"}, in ${mode} mode`, async () => {
        const view = TabLeadingFixture.render(t => {
          t.icon.set("description");
          t.selected.set(selected);
        }, mode);
        await ForcedColorsFixture.activateAsync();
        const read = (): readonly string[] => [".nol-tab-icon", ".nol-tab-label"].flatMap(t => [getComputedStyle(view.part(t)).opacity, getComputedStyle(view.part(t)).color]);
        const plain = read();
        view.update(() => view.host.dimmed.set("asleep"));
        const probe = document.createElement("span");
        probe.style.color = "GrayText";
        view.tab().append(probe);
        const gray = getComputedStyle(probe).color;
        probe.remove();

        expect(read()).toEqual(selected ? plain : ["1", gray, "1", gray]);
      });
});
