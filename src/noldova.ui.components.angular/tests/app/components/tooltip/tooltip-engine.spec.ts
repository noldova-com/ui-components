/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { TooltipPace } from "../../../../src/app/services/tooltip-pace";
import { TooltipFixture } from "../../../../src/testing/models/tooltip-fixture";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { TooltipEngineFixture } from "../../../fixtures/tooltip-engine.fixture";

describe("TooltipEngine", () => {
  const engines = new TooltipEngineFixture();

  beforeEach(() => TestBed.configureTestingModule({ providers: [TooltipFixture.atOnce] }));

  afterEach(() => {
    engines.destroy();
    AppearanceFixture.reset();
    vi.restoreAllMocks();
  });

  it("shows its text, with a description under it, and hides it again", async () => {
    await engines.renderAsync();
    engines.first.description.set("Ctrl+K");
    engines.fixture.detectChanges();
    engines.first.engine.show();
    await DomChangeFixture.untilAsync(() => expect(engines.tooltips()).toHaveLength(1));
    const shown = [engines.first.engine.isShown, document.querySelector(".nol-tooltip-title")?.textContent, document.querySelector(".nol-tooltip-description")?.textContent];
    engines.first.engine.hide();

    expect([shown, engines.first.engine.isShown]).toEqual([[true, "Split the group to the right", "Ctrl+K"], false]);
  });

  it("centres itself on the element its anchor selector finds in the host, and on the host when the selector finds none", async () => {
    await engines.renderAsync();
    engines.first.width.set("6rem");
    engines.first.indent.set("14rem");
    engines.fixture.detectChanges();
    const label = DomFixture.one(engines.anchor(".first"), "[data-truncates]");

    AppearanceFixture.expectPixels(await engines.centresAsync("[data-truncates]"), TooltipEngineFixture.centreOf(label));
    AppearanceFixture.expectPixels(await engines.centresAsync(".missing"), TooltipEngineFixture.centreOf(engines.anchor(".first")));
    expect(TooltipEngineFixture.centreOf(label)).toBeGreaterThan(TooltipEngineFixture.centreOf(engines.anchor(".first")) + 50);
  });

  it("shows one tooltip a page at a time, hiding the one shown before", async () => {
    await engines.renderAsync();
    engines.first.engine.show();
    engines.second.text.set("Close the group");
    engines.second.engine.show();
    await DomChangeFixture.untilAsync(() => expect(engines.tooltips()).toEqual(["Close the group"]));

    expect([engines.first.engine.isShown, engines.second.engine.isShown]).toEqual([false, true]);
  });

  it("follows its text while shown", async () => {
    await engines.renderAsync();
    engines.first.engine.show();
    engines.first.text.set("Split the group down");
    engines.fixture.detectChanges();

    await DomChangeFixture.untilAsync(() => expect(engines.tooltips()).toEqual(["Split the group down"]));
  });

  it("declines while disabled, and hides when it becomes disabled", async () => {
    await engines.renderAsync();
    engines.first.isDisabled.set(true);
    engines.first.engine.show();
    const declined = engines.first.engine.isShown;
    engines.first.isDisabled.set(false);
    engines.first.engine.show();
    engines.first.isDisabled.set(true);
    engines.fixture.detectChanges();
    await engines.fixture.whenStable();

    expect([declined, engines.first.engine.isShown]).toEqual([false, false]);
  });

  it("shows for truncated text only when told, while its text is cut", async () => {
    await engines.renderAsync();
    engines.first.isTruncatedOnly.set(true);
    engines.first.engine.show();
    const whole = engines.first.engine.isShown;
    engines.first.label.set("Split the group to the right, beside the other one");
    engines.first.width.set("2rem");
    engines.fixture.detectChanges();
    engines.first.engine.show();

    expect([whole, engines.first.engine.isShown]).toEqual([false, true]);
  });

  it("adds no document listener for Escape while its hosts are only created, adds one while a tooltip is scheduled and keeps it once shown, and removes it when the tooltip hides", async () => {
    engines.watchListeners();
    await engines.renderAsync();
    const created = engines.listeners();
    engines.first.engine.scheduleShow();
    const scheduled = engines.listeners();
    engines.first.engine.show();
    const shown = [...engines.listeners(), engines.first.engine.isShown];
    engines.first.engine.hide();

    expect([created, scheduled, shown, engines.listeners()]).toEqual([[0, 0], [1, 0], [1, 0, true], [1, 1]]);
  });

  it("removes its listener when it hides while a show is only scheduled, and when a timed show declines", async () => {
    await engines.renderAsync();
    engines.watchListeners();
    engines.first.engine.scheduleShow();
    engines.first.engine.hide();
    const hidden = [...engines.listeners(), TestBed.inject(TooltipPace).isWaiting];
    engines.first.isTruncatedOnly.set(true);
    engines.first.engine.scheduleShow();
    const declining = engines.listeners();
    await expect.poll(() => engines.listeners()).toEqual([2, 2]);

    expect([hidden, declining, engines.first.engine.isShown]).toEqual([[1, 1, false], [2, 1], false]);
  });

  it("keeps its listener through a pending hide, with none shown or shown, and removes it once the hide ends", async () => {
    await engines.renderAsync();
    engines.watchListeners();
    engines.first.engine.leaveAnchor(new PointerEvent("pointerleave"));
    const pending = engines.listeners();
    await expect.poll(() => engines.listeners()).toEqual([1, 1]);
    engines.first.engine.show();
    engines.first.engine.leaveAnchor(new PointerEvent("pointerleave"));
    const shownPending = [...engines.listeners(), engines.first.engine.isShown];
    await DomChangeFixture.untilAsync(() => expect(engines.first.engine.isShown).toBe(false));

    expect([pending, shownPending, engines.listeners()]).toEqual([[1, 0], [2, 1, true], [2, 2]]);
  });

  it("removes a waiting show's listener when another host's schedule takes the pace, and when another host's tooltip opens", async () => {
    await engines.renderAsync();
    engines.watchListeners();
    engines.first.engine.scheduleShow();
    engines.second.engine.scheduleShow();
    const replaced = engines.listeners();
    engines.second.engine.hide();
    engines.first.engine.scheduleShow();
    engines.second.engine.show();
    const opened = [...engines.listeners(), engines.first.engine.isShown, engines.second.engine.isShown];

    expect([replaced, opened]).toEqual([[2, 1], [4, 3, false, true]]);
  });

  it("removes the first host's listener when the second host's tooltip opens and hides the first, and the shown one's when its host is destroyed", async () => {
    await engines.renderAsync();
    engines.watchListeners();
    engines.first.engine.show();
    engines.second.engine.show();
    const replaced = [...engines.listeners(), engines.first.engine.isShown, engines.second.engine.isShown];
    engines.destroy();

    expect([replaced, engines.listeners()]).toEqual([[2, 1, false, true], [2, 2]]);
  });

  it("cancels a scheduled show, and hides a shown tooltip whose hide is pending, on Escape from outside its host, removing its listener each time", async () => {
    await engines.renderAsync();
    engines.watchListeners();
    engines.first.engine.scheduleShow();
    engines.pressEscapeOutside();
    const scheduled = [...engines.listeners(), TestBed.inject(TooltipPace).isWaiting, engines.first.engine.isShown];
    engines.second.engine.show();
    engines.second.engine.leaveAnchor(new PointerEvent("pointerleave"));
    const taken = !engines.pressEscapeOutside();

    expect([scheduled, [...engines.listeners(), taken, engines.second.engine.isShown]]).toEqual([[1, 1, false, false], [2, 2, true, false]]);
  });

  it("dismisses a shown tooltip on the event that asks, taking the event, and leaves an event alone with none shown", async () => {
    await engines.renderAsync();
    const idle = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
    engines.first.engine.dismiss(idle);
    engines.first.engine.show();
    const asked = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
    engines.first.engine.dismiss(asked);

    expect([idle.defaultPrevented, asked.defaultPrevented, engines.first.engine.isShown]).toEqual([false, true, false]);
  });

  it("shows on the keyboard's focus and hides when the focus leaves", async () => {
    await engines.renderAsync();
    engines.anchor(".before").focus();
    await userEvent.keyboard("{Tab}");
    await DomChangeFixture.untilAsync(() => expect(engines.first.engine.isShown).toBe(true));
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");

    await DomChangeFixture.untilAsync(() => expect(engines.first.engine.isShown).toBe(false));
  });

  it("describes its anchor by its text unless the text is the anchor's name, and by its description", async () => {
    await engines.renderAsync();
    const described = engines.anchor(".first").getAttribute("aria-describedby");
    engines.second.text.set("Split");
    engines.second.description.set("Ctrl+K");
    engines.fixture.detectChanges();
    await engines.fixture.whenStable();
    const ids = engines.anchor(".second").getAttribute("aria-describedby")?.split(" ") ?? [];

    expect(document.getElementById(described ?? "")?.textContent).toBe("Split the group to the right");
    expect(ids.map(t => document.getElementById(t)?.textContent)).toEqual(["Ctrl+K"]);
  });
});
