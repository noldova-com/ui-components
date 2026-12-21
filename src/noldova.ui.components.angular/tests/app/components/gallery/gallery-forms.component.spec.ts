/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { GalleryFormsFixture } from "../../../fixtures/gallery-forms.fixture";
import { GalleryFixture } from "../../../fixtures/gallery.fixture";
import { MotionFixture } from "../../../fixtures/motion.fixture";

describe("GalleryFormsComponent", () => {
  afterEach(() => {
    AppearanceFixture.reset();
  });

  it("lets the sample controls be used: a toggle button, a checkbox and a select", async () => {
    const forms = await GalleryFormsFixture.showAsync();
    const toggle = DomFixture.oneOf(forms.host, "[aria-pressed]", HTMLButtonElement);
    const checkbox = DomFixture.oneOf(forms.host, "nol-checkbox input", HTMLInputElement);
    const select = DomFixture.oneOf(forms.host, ".nol-select-button", HTMLButtonElement);

    toggle.click();
    checkbox.click();
    select.click();
    await forms.fixture.whenStable();
    DomFixture.one(document, ".nol-select-option[data-value='two']").click();
    forms.fixture.detectChanges();
    await forms.fixture.whenStable();

    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    expect(checkbox.checked).toBe(false);
    expect(select.textContent).toContain("Second option");
  });

  it("opens a chevron's menu in the address bar specimen, which says its folder holds nothing", async () => {
    const forms = await GalleryFormsFixture.showAsync();
    const chevron = DomFixture.at(DomFixture.all(forms.host, ".nol-gallery-specimen[aria-label=\"Address bar\"] .nol-address-bar-chevron"), 0);

    chevron.click();
    await forms.fixture.whenStable();

    await DomChangeFixture.untilAsync(() => expect(DomFixture.all(document, "nol-menu [nol-menu-item]").map(t => t.textContent?.trim())).toEqual(["No folders"]));
  });

  it("lets the radios and the choice rows be picked, and shows a radio's keyboard focus and a wrapped choice row", async () => {
    const forms = await GalleryFormsFixture.showAsync();
    const sample = DomFixture.allOf(forms.specimenCell("Radio", "Picked"), "input", HTMLInputElement);
    const grouped = forms.specimenCell("Choice row", "Radios in a group, with descriptions");
    const branches = DomFixture.allOf(grouped, "input", HTMLInputElement);
    const checks = DomFixture.allOf(forms.specimenCell("Choice row", "Checkboxes"), "input", HTMLInputElement);

    const before = [sample.map(t => t.checked), branches.map(t => t.checked), checks.map(t => t.checked)];
    DomFixture.at(sample, 1).click();
    DomFixture.at(DomFixture.all(grouped, ".nol-choice-row-description"), 1).click();
    DomFixture.at(checks, 1).click();
    DomFixture.at(checks, 0).click();
    forms.fixture.detectChanges();
    await forms.fixture.whenStable();

    expect(before).toEqual([[true, false], [true, false, false], [true, false]]);
    expect([sample.map(t => t.checked), branches.map(t => t.checked), checks.map(t => t.checked)]).toEqual([[false, true], [false, true, false], [false, true]]);
    const focused = DomFixture.oneOf(forms.specimenCell("Radio", "Focus"), "input", HTMLInputElement);
    const wrapped = DomFixture.one(forms.specimenCell("Choice row", "Long text"), ".nol-choice-row-label");

    expect([focused.getAttribute("data-nol-state"), getComputedStyle(focused).outlineStyle]).toEqual(["Focus", "solid"]);
    expect(wrapped.getBoundingClientRect().height).toBeGreaterThan(1.5 * Number.parseFloat(getComputedStyle(wrapped).lineHeight));
    expect([forms.specimenCell("Radio", "Disabled"), forms.specimenCell("Choice row", "Disabled")].map(t => DomFixture.oneOf(t, "input", HTMLInputElement).getAttribute("aria-disabled")))
      .toEqual(["true", "true"]);
  });

  it("shows the outlined button with its glyph and the filled icon button among their section's cells", async () => {
    const forms = await GalleryFormsFixture.showAsync();
    const outlined = DomFixture.all(forms.host, ".nol-button-outlined");
    const filled = forms.buttons(".nol-icon-button-filled");

    expect(outlined.map(t => [t.querySelector("[nolButtonIcon]")?.textContent, t.querySelector("[data-truncates]")?.textContent])).toEqual(Array(3).fill(["shield", "Ask first"]));
    expect(filled.map(t => [t.getAttribute("aria-label"), t.disabled])).toEqual([["Send", false], ["Filled, disabled", true], ["Send", false]]);
  });

  it("shows the accent button's own cells, its default, hover, disabled and focus, at the chip's height", async () => {
    const forms = await GalleryFormsFixture.showAsync();
    const accent = forms.buttons(".nol-button-accent");

    expect(accent.map(t => [t.closest("nol-gallery-cell")?.getAttribute("aria-label"), t.textContent?.trim(), t.disabled]))
      .toEqual([["Accent", "Open", false], ["Accent, hover", "Open", false], ["Accent, disabled", "Open", true], ["Accent, focus", "Open", false]]);
    for (const button of accent)
      AppearanceFixture.expectPixels(button.getBoundingClientRect().height, AppearanceFixture.measureLook("chip"));
    expect([DomFixture.at(accent, 1).getAttribute("data-nol-state"), DomFixture.at(accent, 3).getAttribute("data-nol-state")]).toEqual(["Hover", "Focus"]);
  });

  it("shows the danger button's own cells, its default, hover, disabled and focus, at the primary button's size", async () => {
    const forms = await GalleryFormsFixture.showAsync();
    const danger = forms.buttons(".nol-button-danger");
    const primary = DomFixture.one(forms.host, ".nol-button:not(.nol-button-secondary, .nol-button-text, .nol-button-outlined, .nol-button-danger)");

    expect(danger.map(t => [t.closest("nol-gallery-cell")?.getAttribute("aria-label"), t.textContent?.trim(), t.disabled]))
      .toEqual([["Danger", "Delete", false], ["Danger, hover", "Delete", false], ["Danger, disabled", "Delete", true], ["Danger, focus", "Delete", false]]);
    for (const button of danger)
      AppearanceFixture.expectPixels(button.getBoundingClientRect().height, primary.getBoundingClientRect().height);
    const [rest, hover] = danger.map(t => getComputedStyle(t).backgroundColor);
    expect([rest, hover, rest === hover]).toEqual([
      GalleryFixture.colorOf(DomFixture.present(DomFixture.at(danger, 0).parentElement), "background-color", "var(--nol-error)"),
      GalleryFixture.colorOf(DomFixture.present(DomFixture.at(danger, 1).parentElement), "background-color", "var(--nol-button-danger-hover)"), false]);
  });

  it("shows the icon button's tab action cells, its default and hover, and its compact one in hover, 1.25rem across, each with a tab close's fill", async () => {
    const forms = await GalleryFormsFixture.showAsync();
    const actions = forms.buttons(".nol-icon-button-tab-action");
    const [rest, hover, compact] = actions.map(t => getComputedStyle(t, "::before").backgroundColor);
    const compactButton = DomFixture.oneOf(forms.cell("Compact tab action, hover"), "button", HTMLButtonElement);
    const compactBox = compactButton.getBoundingClientRect();

    expect(actions.map(t => t.closest("nol-gallery-cell")?.getAttribute("aria-label"))).toEqual(["Tab action", "Tab action, hover", "Compact tab action, hover"]);
    expect(actions.map(t => getComputedStyle(t, "::before").width)).toEqual(Array(3).fill(`${AppearanceFixture.measureLook("tab-close")}px`));
    expect([rest, rest === hover, compact === hover, actions.map(t => t.classList.contains("nol-icon-button-compact"))]).toEqual(["rgba(0, 0, 0, 0)", false, true, [false, false, true]]);
    AppearanceFixture.expectPixels(compactBox.width, AppearanceFixture.toPixels(1.25));
    AppearanceFixture.expectPixels(compactBox.height, AppearanceFixture.toPixels(1.25));
  });

  for (const mode of AppearanceFixture.modes)
    it(`shows a busy button, icon button, split button and split text button, each with its spinner centred in place of its content, in ${mode}`, async () => {
      const forms = await GalleryFormsFixture.showAsync();
      AppearanceFixture.apply(DefaultTheme.theme, mode);
      const busy = GalleryFixture.busyControls(forms.host);

      expect(busy.map(t => [t.closest("nol-gallery-cell")?.getAttribute("aria-label"), t.matches(".nol-button"), t.closest("nol-split-button, nol-split-text-button")?.localName]))
        .toEqual([["Busy", true, undefined], ["Busy", false, undefined], ["Busy", false, "nol-split-button"], ["Busy", false, "nol-split-text-button"]]);
      for (const control of busy)
        GalleryFixture.expectSpinnerCentred(control);
    });

  it("shows several pulsing dots, each beside its name, and a spinner, all still when reduced motion is preferred", async () => {
    const forms = await GalleryFormsFixture.showAsync();
    const dots = [...forms.cell("Several at work").querySelectorAll<HTMLElement>(".nol-gallery-motion-dot")];
    const ring = DomFixture.one(forms.cell("Turning on the same beat"), ".nol-spinner-ring");
    const names = (): readonly string[] => [...dots, ring].map(t => getComputedStyle(t).animationName);
    const moving = names();
    await MotionFixture.reduceForTestAsync();

    expect(dots.map(t => t.parentElement?.textContent?.trim())).toEqual(["Build", "Tests", "Review", "Release notes", "Documents"]);
    expect(moving.map(t => t === "nol-motion-pulse" || t.endsWith("nol-spinner-turn"))).toEqual(Array(6).fill(true));
    expect(names()).toEqual(Array(6).fill("none"));
  });

  it("shows the overlay text button between two overlay icon buttons at one height and centre line, inside its picture", async () => {
    const forms = await GalleryFormsFixture.showAsync();
    const cell = forms.cell("Overlay, in a row with icon buttons");
    const picture = DomFixture.one(cell, ".nol-gallery-picture").getBoundingClientRect();
    const buttons = DomFixture.allOf(cell, "button", HTMLButtonElement);
    const out = DomFixture.at(buttons, 0);
    const fit = DomFixture.at(buttons, 1);
    const zoomIn = DomFixture.at(buttons, 2);
    const pill = fit.getBoundingClientRect();

    expect(buttons.map(t => t.getAttribute("aria-label") ?? t.textContent?.trim())).toEqual(["Zoom out", "100%", "Zoom in"]);
    for (const circle of [out, zoomIn]) {
      AppearanceFixture.expectPixels(forms.circleHeight(circle), pill.height);
      AppearanceFixture.expectPixels(forms.centreLine(circle), forms.centreLine(fit));
    }
    expect(buttons.every(t => forms.inside(t, picture))).toBe(true);
  });

  it("shows the overlay row on the overlay backdrop in the overlay control's fill, its hovered Zoom in with the overlay control's hover over it", async () => {
    const forms = await GalleryFormsFixture.showAsync();
    const cell = forms.cell("Overlay, on the overlay backdrop, Zoom in hovered");
    const buttons = DomFixture.allOf(cell, "button", HTMLButtonElement);
    const zoomIn = getComputedStyle(DomFixture.at(buttons, 2), "::before");
    const fill = GalleryFixture.colorOf(cell, "background-color", "var(--nol-overlay-control)");
    const layer = GalleryFixture.colorOf(cell, "background-image", "linear-gradient(var(--nol-overlay-control-hover), var(--nol-overlay-control-hover))");

    expect([getComputedStyle(DomFixture.one(cell, ".nol-gallery-picture")).backgroundColor, getComputedStyle(DomFixture.at(buttons, 0), "::before").backgroundColor,
      getComputedStyle(DomFixture.at(buttons, 1)).backgroundColor]).toEqual([GalleryFixture.colorOf(cell, "background-color", "var(--nol-overlay)"), fill, fill]);
    expect([zoomIn.backgroundColor, zoomIn.backgroundImage]).toEqual([fill, `${layer}, none`]);
  });

  it("shows the text field on several lines, a four-row textarea in its own cell", async () => {
    const forms = await GalleryFormsFixture.showAsync();
    const field = DomFixture.oneOf(forms.cell("Several lines"), "textarea", HTMLTextAreaElement);

    expect([field.classList.contains("nol-text-field"), field.rows, field.placeholder, getComputedStyle(field).resize]).toEqual([true, 4, "What this teammate does", "vertical"]);
  });

  it("leaves half a rem on both sides of the shared configuration tables, so they need no scrolling and the hovered row's band shows whole", async () => {
    const forms = await GalleryFormsFixture.showAsync();
    const holders = DomFixture.all(forms.host, ".nol-gallery-table-holder:has(.nol-configuration-table-shared)");
    const room = AppearanceFixture.measureLook("space-2");
    const row = DomFixture.one(forms.host, ".nol-gallery-table-holder tbody > tr[data-nol-state=\"Hover\"]");
    const holder = DomFixture.closest(row, ".nol-gallery-table-holder").getBoundingClientRect();

    expect(holders.map(t => [Number.parseFloat(getComputedStyle(t).paddingInlineStart), Number.parseFloat(getComputedStyle(t).paddingInlineEnd), t.scrollWidth <= t.clientWidth]))
      .toEqual([[room, room, true], [room, room, true], [room, room, true]]);
    expect(forms.bandStart(DomFixture.present(row.firstElementChild), "::before")).toBeGreaterThanOrEqual(holder.left - 0.5);
    expect(forms.bandEnd(DomFixture.present(row.lastElementChild), "::after")).toBeLessThanOrEqual(holder.right + 0.5);
  });

  it("shows the invalid field with its dashed CanvasText border, twice as wide, under forced colors", async () => {
    const forms = await GalleryFormsFixture.showAsync();
    const invalid = DomFixture.one(forms.host, ".nol-gallery-invalid [aria-invalid=true]");
    await ForcedColorsFixture.activateAsync();
    try {
      const style = getComputedStyle(invalid);

      expect([style.borderTopStyle, parseFloat(style.borderTopWidth), style.borderTopColor])
        .toEqual(["dashed", AppearanceFixture.measureLook("border-width") * 2, ForcedColorsFixture.resolve("CanvasText")]);
    }
    finally {
      await ForcedColorsFixture.resetAsync();
    }
  });
});
