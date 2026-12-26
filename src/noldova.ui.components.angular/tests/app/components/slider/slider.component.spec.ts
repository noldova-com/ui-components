/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FormField, disabled, form, max, min } from "@angular/forms/signals";
import { userEvent } from "vitest/browser";

import { SliderComponent } from "../../../../src/app/components/slider/slider.component";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { SliderFixture } from "../../../fixtures/slider.fixture";

interface OpacitySettings {
  opacity: number;
  locked: boolean;
}

@Component({
  imports: [SliderComponent, FormField],
  template: `<nol-slider label="Opacity" [formField]="settings.opacity" /><button type="button" class="after">After</button>`
})
class SliderFormHostComponent {
  public readonly model = signal<OpacitySettings>({ opacity: 30, locked: false });
  public readonly settings = form(this.model, path => {
    disabled(path.opacity, ({ valueOf }) => valueOf(path.locked));
    min(path.opacity, 10);
    max(path.opacity, 90);
  });
}

describe("SliderComponent", () => {
  let view: SliderFixture;

  afterEach(() => AppearanceFixture.reset());

  it("is a thumb with the slider role, named by its label, carrying its range, its value and the value's text, which also shows beside the track", () => {
    view = new SliderFixture();
    const attributes = ["role", "aria-label", "aria-valuemin", "aria-valuemax", "aria-valuenow", "aria-valuetext", "tabindex"].map(t => view.thumb().getAttribute(t));

    expect(attributes).toEqual(["slider", "Background opacity", "0", "100", "50", "50", "0"]);
    expect(view.shownText().textContent.trim()).toBe("50");
    expect(view.valueText().getAttribute("aria-hidden")).toBe("true");
  });

  it("describes its thumb by the elements it is given, and by nothing when given none", () => {
    view = new SliderFixture();
    const unbound = view.thumb().getAttribute("aria-describedby");
    view.update(() => view.host.describedBy.set("hint error"));

    expect([unbound, view.thumb().getAttribute("aria-describedby")]).toEqual([null, "hint error"]);
  });

  it("writes its value with the format it is given, beside the track and as the thumb's value text", () => {
    view = new SliderFixture();
    view.update(() => view.host.format.set(t => `${t}%`));

    expect(view.state()).toEqual(["50", "50%", "50%"]);
  });

  it("moves by a step on the arrow keys, by ten steps on Page Up and Page Down, and to its ends on Home and End, binding each value back to its owner", async () => {
    view = new SliderFixture();
    view.thumb().focus();

    expect(await view.pressAsync(["ArrowRight", "ArrowUp", "ArrowLeft", "ArrowDown", "PageUp", "PageDown", "Home", "End"])).toEqual([55, 60, 55, 50, 100, 50, 0, 100]);
    expect(view.state()).toEqual(["100", "100", "100"]);
  });

  it("stops at its ends, so a key past an end leaves the value there", async () => {
    view = new SliderFixture();
    view.update(() => view.host.value.set(95));
    view.thumb().focus();

    expect(await view.pressAsync(["PageUp", "ArrowRight", "End", "Home", "PageDown", "ArrowLeft"])).toEqual([100, 100, 100, 0, 0, 0]);
  });

  it("takes the keys it uses from the page, and leaves Tab and other keys alone", () => {
    view = new SliderFixture();
    const keys = ["ArrowRight", "PageUp", "Home", "Tab", "a"].map(key => {
      const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
      view.thumb().dispatchEvent(event);
      return event.defaultPrevented;
    });

    expect(keys).toEqual([true, true, true, false, false]);
  });

  it("shows a value off its steps or out of its range at the nearest step within it, and reports one only once it moves", async () => {
    view = new SliderFixture();
    const shown: (string | null)[] = [];
    for (const given of [37, 38, 103, -4, Number.NaN]) {
      view.update(() => view.host.value.set(given));
      shown.push(view.thumb().getAttribute("aria-valuenow"));
    }
    view.update(() => view.host.value.set(37));
    view.thumb().focus();
    const moved = await view.pressAsync(["ArrowRight"]);

    expect(shown).toEqual(["35", "40", "100", "0", "0"]);
    expect(moved).toEqual([40]);
  });

  it("ends its track at the last step below a maximum that falls between steps", async () => {
    view = new SliderFixture();
    view.update(() => {
      view.host.max.set(10);
      view.host.step.set(3);
      view.host.value.set(0);
    });
    view.thumb().focus();
    const values = await view.pressAsync(["End", "ArrowLeft"]);

    expect([view.thumb().getAttribute("aria-valuemax"), values]).toEqual(["9", [9, 6]]);
    AppearanceFixture.expectPixels(SliderFixture.center(view.thumb().getBoundingClientRect()), SliderFixture.center(view.track().getBoundingClientRect()) + view.track().getBoundingClientRect().width * (6 / 9 - 0.5));
  });

  it("ends its track at a decimal maximum its steps reach, and below one they pass", async () => {
    view = new SliderFixture();
    const ends: (string | null)[] = [];
    const measure = (least: number, most: number, step: number): void => {
      view.update(() => {
        view.host.min.set(least);
        view.host.max.set(most);
        view.host.step.set(step);
      });
      ends.push(view.thumb().getAttribute("aria-valuemax"));
    };
    measure(0, 0.3, 0.1);
    measure(0, 0.35, 0.1);
    measure(0, 0.7, 0.1);
    measure(0.1, 0.4, 0.1);
    measure(-0.3, 0, 0.1);
    measure(0, 1.1, 0.05);
    measure(0, 4.35, 0.01);
    measure(0, 0.3, 0.1);
    view.update(() => view.host.value.set(0));
    view.thumb().focus();
    const chosen = await view.pressAsync(["End"]);

    expect([ends, chosen]).toEqual([["0.3", "0.3", "0.7", "0.4", "0", "1.1", "4.35", "0.3"], [0.3]]);
  });

  it("reaches and writes the end of a range whose numbers are written with an exponent, by key and by a drag", async () => {
    view = new SliderFixture();
    view.holdCapture();
    const ends: unknown[] = [];
    for (const { least, most } of [{ least: 0, most: 3e-7 }, { least: 0, most: 3.5e-7 }, { least: 1.5e-7, most: 4.5e-7 }]) {
      view.update(() => {
        view.host.min.set(least);
        view.host.max.set(most);
        view.host.step.set(1e-7);
        view.host.value.set(least);
      });
      view.thumb().focus();
      const chosen = await view.pressAsync(["ArrowRight", "End"]);
      view.update(() => view.host.value.set(least));
      const box = view.track().getBoundingClientRect();
      view.pointer("pointerdown", box.right - 1);
      view.pointer("pointerup", box.right - 1);
      ends.push([...chosen, view.host.value(), view.thumb().getAttribute("aria-valuemax"), view.shownText().textContent.trim()]);
    }

    expect(ends).toEqual([[1e-7, 3e-7, 3e-7, "3e-7", "0.0000003"], [1e-7, 3e-7, 3e-7, "3e-7", "0.0000003"], [2.5e-7, 4.5e-7, 4.5e-7, "4.5e-7", "0.00000045"]]);
  });

  it("counts at most the decimals a number can be written with", () => {
    view = new SliderFixture();
    view.update(() => {
      view.host.min.set(0);
      view.host.step.set(1e-150);
      view.host.value.set(0);
    });

    expect(view.state()).toEqual(["0", "0", "0"]);
  });

  it("keeps decimal steps exact and writes as many decimals as its step has", async () => {
    view = new SliderFixture();
    view.update(() => {
      view.host.min.set(0);
      view.host.max.set(1);
      view.host.step.set(0.1);
      view.host.value.set(0.2);
    });
    view.thumb().focus();

    expect(await view.pressAsync(["ArrowRight", "ArrowRight", "PageDown"])).toEqual([0.3, 0.4, 0]);
    view.update(() => view.host.value.set(0.7));
    expect(view.state()).toEqual(["0.7", "0.7", "0.7"]);
  });

  it("puts the thumb at the track's start and moves nowhere when the range is empty", async () => {
    view = new SliderFixture();
    view.update(() => {
      view.host.min.set(40);
      view.host.max.set(40);
      view.host.value.set(40);
    });
    view.thumb().focus();
    const values = await view.pressAsync(["ArrowRight", "End"]);

    expect([values, view.thumb().getAttribute("aria-valuemin"), view.thumb().getAttribute("aria-valuemax")]).toEqual([[40, 40], "40", "40"]);
    AppearanceFixture.expectPixels(SliderFixture.center(view.thumb().getBoundingClientRect()), view.track().getBoundingClientRect().left);
  });

  it("counts a step that is not a positive number as 1", async () => {
    view = new SliderFixture();
    view.update(() => view.host.step.set(0));
    view.thumb().focus();

    expect(await view.pressAsync(["ArrowRight", "ArrowLeft"])).toEqual([51, 50]);
  });

  it("moves the thumb to a primary press on its track, focusing it, follows the drag to both ends and past them, snapping to steps, and stops at the release", () => {
    view = new SliderFixture();
    view.holdCapture();
    const box = view.track().getBoundingClientRect();

    view.pointer("pointerdown", box.left + box.width * 0.3, 2);
    const ignored = [view.host.value(), document.activeElement === view.thumb()];
    view.pointer("pointerdown", box.left + box.width * 0.31);
    const pressed = [view.host.value(), document.activeElement === view.thumb()];
    view.pointer("pointermove", Math.max(box.left - 40, 1));
    const start = [view.host.value(), SliderFixture.center(view.thumb().getBoundingClientRect())];
    view.pointer("pointermove", box.right + 40);
    const end = [view.host.value(), SliderFixture.center(view.thumb().getBoundingClientRect())];
    view.pointer("pointermove", box.left + box.width * 0.62);
    const snapped = view.host.value();
    view.pointer("pointerup", box.left + box.width * 0.62);
    view.pointer("pointermove", box.left + box.width * 0.1);

    expect([ignored, pressed, start[0], end[0], snapped, view.host.value()]).toEqual([[50, false], [30, true], 0, 100, 60, 60]);
    AppearanceFixture.expectPixels(Number(start[1]), box.left);
    AppearanceFixture.expectPixels(Number(end[1]), box.right);
  });

  it("changes nothing on keys or the pointer while disabled, staying focusable and marked disabled, dimmed and without the pointer cursor", async () => {
    view = new SliderFixture();
    view.update(() => view.host.disabled.set(true));
    view.holdCapture();
    view.thumb().focus();
    const keys = await view.pressAsync(["ArrowRight", "End"]);
    const box = view.track().getBoundingClientRect();
    view.pointer("pointerdown", box.left);

    expect([keys, view.host.value(), view.thumb().getAttribute("aria-disabled"), view.thumb().tabIndex, document.activeElement === view.thumb()]).toEqual([[50, 50], 50, "true", 0, true]);
    expect([getComputedStyle(view.track()).opacity, getComputedStyle(view.valueText()).opacity, getComputedStyle(view.track()).cursor]).toEqual(["0.5", "0.5", "default"]);
  });

  it("ends a drag once it is disabled, and doesn't take it up again once it is enabled", () => {
    view = new SliderFixture();
    view.holdCapture();
    const box = view.track().getBoundingClientRect();
    const isPressed = (): boolean => view.slider().classList.contains("nol-slider-pressed");
    view.pointer("pointerdown", box.left + box.width * 0.3);
    const dragged = [view.host.value(), isPressed()];
    view.update(() => view.host.disabled.set(true));
    view.pointer("pointermove", box.left + box.width * 0.8);
    const disabled = [view.host.value(), isPressed()];
    view.update(() => view.host.disabled.set(false));
    view.pointer("pointermove", box.left + box.width * 0.6);

    expect([dragged, disabled, view.host.value()]).toEqual([[30, true], [30, false], 30]);
  });

  it.each(["focus", "value"])("starts no drag when its app disables it at once on the press's %s", async cause => {
    view = new SliderFixture();
    view.holdCapture();
    const disable = (): void => view.update(() => view.host.disabled.set(true));
    if (cause === "focus")
      view.thumb().addEventListener("focus", disable, { once: true });
    else
      view.component().value.subscribe(disable);
    const box = view.track().getBoundingClientRect();
    const read = (): unknown[] => [view.host.value(), view.slider().classList.contains("nol-slider-pressed")];
    view.pointer("pointerdown", box.left + box.width * 0.3);
    const pressed = read();
    view.pointer("pointermove", box.left + box.width * 0.8);
    const moved = read();
    view.update(() => view.host.disabled.set(false));
    view.pointer("pointermove", box.left + box.width * 0.6);

    const value = cause === "focus" ? 50 : 30;
    expect([pressed, moved, read()]).toEqual([[value, false], [value, false], [value, false]]);
  });

  it("reports a touch when the focus leaves it, for nothing or for another element", async () => {
    view = new SliderFixture();
    view.thumb().focus();
    await view.pressAsync(["ArrowRight"]);
    const moving = view.host.touches;
    await userEvent.tab();
    view.fixture.detectChanges();

    expect([moving, view.host.touches, document.activeElement?.textContent]).toEqual([0, 1, "After"]);
  });

  it("keeps the track's length while its value changes, holding the room of its widest text", () => {
    view = new SliderFixture();
    view.update(() => view.host.format.set(t => `${t}%`));
    const widths: number[] = [];
    for (const given of [0, 5, 100]) {
      view.update(() => view.host.value.set(given));
      widths.push(view.track().getBoundingClientRect().width);
    }

    expect(widths).toEqual([DomFixture.at(widths, 0), DomFixture.at(widths, 0), DomFixture.at(widths, 0)]);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`draws a round thumb of the color slider's height on a rail of the meter's height centred on it, filled in the accent to the thumb's center, and its text the meter's gap after the track, in the ${theme.id} theme in ${mode} mode`, () => {
        view = new SliderFixture(theme, mode);
        view.update(() => view.host.value.set(30));
        const size = AppearanceFixture.measureLook("color-slider-height");
        const thumbBox = view.thumb().getBoundingClientRect();
        const trackBox = view.track().getBoundingClientRect();
        const railBox = view.rail().getBoundingClientRect();
        const fillBox = view.fill().getBoundingClientRect();
        const sliderBox = view.slider().getBoundingClientRect();

        AppearanceFixture.expectPixels(thumbBox.width, size);
        AppearanceFixture.expectPixels(thumbBox.height, size);
        expect(getComputedStyle(view.thumb()).borderRadius).toBe("50%");
        AppearanceFixture.expectPixels(SliderFixture.center(thumbBox), trackBox.left + trackBox.width * 0.3);
        AppearanceFixture.expectPixels(SliderFixture.middle(thumbBox), SliderFixture.middle(railBox));
        AppearanceFixture.expectPixels(railBox.height, AppearanceFixture.measureLook("meter-height"));
        AppearanceFixture.expectPixels(railBox.left, sliderBox.left);
        AppearanceFixture.expectPixels(trackBox.left - railBox.left, size / 2);
        AppearanceFixture.expectPixels(fillBox.left, railBox.left);
        AppearanceFixture.expectPixels(fillBox.right, SliderFixture.center(thumbBox));
        AppearanceFixture.expectPixels(view.valueText().getBoundingClientRect().left - railBox.right, AppearanceFixture.measureLook("meter-gap"));
        AppearanceFixture.expectPixels(view.valueText().getBoundingClientRect().right, sliderBox.right);
        expect([getComputedStyle(view.fill()).backgroundColor, getComputedStyle(view.thumb()).backgroundColor]).toEqual([
          AppearanceFixture.readColor(theme, mode, "accent"), AppearanceFixture.readColor(theme, mode, "accent")]);
        expect(getComputedStyle(view.valueText()).color).toBe(AppearanceFixture.readColor(theme, mode, "text-muted"));
      });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`takes presses on a track the toolbar button's height, rings the thumb in the strong text color under the pointer, and in the accent with an accent outer line while pressed, hovered or not, in the ${theme.id} theme in ${mode} mode`, () => {
        view = new SliderFixture(theme, mode);
        view.holdCapture();
        const box = view.track().getBoundingClientRect();
        const rest = view.thumbLook();
        view.thumb().setAttribute("data-nol-state", "Hover");
        const hovered = view.thumbLook();
        view.thumb().removeAttribute("data-nol-state");
        view.pointer("pointerdown", box.left + box.width / 2);
        const pressed = view.thumbLook();
        view.thumb().setAttribute("data-nol-state", "Hover");
        const pressedHovered = view.thumbLook();
        view.thumb().removeAttribute("data-nol-state");
        view.pointer("pointerup", box.left + box.width / 2);
        const released = view.thumbLook();
        view.update(() => view.host.disabled.set(true));
        view.thumb().setAttribute("data-nol-state", "Hover");
        const disabledHover = view.thumbLook();
        const panel = AppearanceFixture.readColor(theme, mode, "panel");
        const accent = AppearanceFixture.readColor(theme, mode, "accent");
        const strong = AppearanceFixture.readColor(theme, mode, "text-strong");
        const line = `0px 0px 0px ${AppearanceFixture.measureLook("border-width")}px`;

        AppearanceFixture.expectPixels(box.height, AppearanceFixture.measureLook("toolbar-button"));
        expect(box.height).toBeGreaterThanOrEqual(AppearanceFixture.toPixels(1.5));
        expect([rest, hovered, pressed, pressedHovered, released, disabledHover]).toEqual([[accent, panel, `${strong} ${line}`], [accent, strong, `${strong} ${line}`],
          [accent, accent, `${accent} ${line}`], [accent, accent, `${accent} ${line}`], [accent, panel, `${strong} ${line}`], [accent, panel, `${strong} ${line}`]]);
      });

  for (const mode of AppearanceFixture.modes)
    it(`changes the thumb's ring by at least 3:1 against its rest look under the pointer and while pressed, in the default theme, whose colors are the shipped ones, in ${mode} mode`, () => {
      view = new SliderFixture(DefaultTheme.theme, mode);
      view.holdCapture();
      const box = view.track().getBoundingClientRect();
      const rest = view.thumbRing();
      view.thumb().setAttribute("data-nol-state", "Hover");
      const hovered = view.thumbRing();
      view.thumb().removeAttribute("data-nol-state");
      view.pointer("pointerdown", box.left + box.width / 2);
      const pressed = view.thumbRing();
      view.pointer("pointerup", box.left + box.width / 2);

      expect([AppearanceFixture.contrast(hovered, rest) >= 3, AppearanceFixture.contrast(pressed, rest) >= 3]).toEqual([true, true]);
    });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`outlines the keyboard focus in the accent, two border widths wide, just outside the thumb's outer line, in the ${theme.id} theme in ${mode} mode`, () => {
        view = new SliderFixture(theme, mode);
        const rest = view.thumbOutline();
        view.thumb().setAttribute("data-nol-state", "Focus");
        const width = AppearanceFixture.measureLook("border-width");

        expect(rest[0]).toBe("none");
        expect(view.thumbOutline()).toEqual(["solid", AppearanceFixture.readColor(theme, mode, "accent"), width * 2, width]);
      });

  for (const mode of AppearanceFixture.modes)
    it(`draws the rail's outline, the fill and the thumb in CanvasText, the focus outline in Highlight, and a hovered thumb's dashed outline in Highlight, as every hovered control's, and a disabled fill and thumb in GrayText, under forced colors in ${mode} mode`, async () => {
      view = new SliderFixture(DefaultTheme.theme, mode);
      await ForcedColorsFixture.activateAsync();
      try {
        view.thumb().setAttribute("data-nol-state", "Focus");
        const width = AppearanceFixture.measureLook("border-width") * 2;
        const railStyle = getComputedStyle(view.rail());
        const focused = getComputedStyle(view.thumb());
        const looks = [railStyle.outlineColor, getComputedStyle(view.fill()).backgroundColor, focused.backgroundColor, focused.outlineColor, Number.parseFloat(focused.outlineWidth)];
        view.thumb().setAttribute("data-nol-state", "Hover");
        const hoveredStyle = getComputedStyle(view.thumb());
        const hovered = [hoveredStyle.backgroundColor, hoveredStyle.borderTopColor, hoveredStyle.outlineStyle, hoveredStyle.outlineColor, Number.parseFloat(hoveredStyle.outlineWidth)];
        view.update(() => view.host.disabled.set(true));

        expect(looks).toEqual([ForcedColorsFixture.resolve("CanvasText"), ForcedColorsFixture.resolve("CanvasText"), ForcedColorsFixture.resolve("CanvasText"),
          ForcedColorsFixture.resolve("Highlight"), width]);
        expect(hovered).toEqual([ForcedColorsFixture.resolve("CanvasText"), ForcedColorsFixture.resolve("Canvas"), "dashed", ForcedColorsFixture.resolve("Highlight"), width / 2]);
        expect([getComputedStyle(view.fill()).backgroundColor, getComputedStyle(view.thumb()).backgroundColor]).toEqual([ForcedColorsFixture.resolve("GrayText"), ForcedColorsFixture.resolve("GrayText")]);
      } finally {
        await ForcedColorsFixture.resetAsync();
      }
    });

  for (const mode of AppearanceFixture.modes)
    it(`keeps the keyboard focus's solid Highlight outline on a hovered thumb, and draws a pressed thumb's outer line in Highlight on its Canvas ring, under forced colors in ${mode} mode`, async () => {
      view = new SliderFixture(DefaultTheme.theme, mode);
      view.holdCapture();
      await ForcedColorsFixture.activateAsync();
      try {
        const width = AppearanceFixture.measureLook("border-width");
        DomFixture.one(DomFixture.host(view.fixture), ".before").focus();
        await userEvent.tab();
        view.thumb().setAttribute("data-nol-state", "Hover");
        const focusedHovered = [document.activeElement === view.thumb(), ...view.thumbForcedLook()];
        view.thumb().removeAttribute("data-nol-state");
        const box = view.track().getBoundingClientRect();
        view.pointer("pointerdown", box.left + box.width / 2);
        const pressed = view.thumbForcedLook();
        view.pointer("pointerup", box.left + box.width / 2);
        const canvas = ForcedColorsFixture.resolve("Canvas");
        const highlight = ForcedColorsFixture.resolve("Highlight");
        const line = `0px 0px 0px ${width}px`;

        expect(focusedHovered).toEqual([true, "solid", highlight, width * 2, canvas, `${ForcedColorsFixture.resolve("CanvasText")} ${line}`]);
        expect(pressed.slice(3)).toEqual([canvas, `${highlight} ${line}`]);
      } finally {
        await ForcedColorsFixture.resetAsync();
      }
    });

  it("lays its value out from the inline start in a right-to-left layout, filling from the right, taking presses from the right and moving up on Arrow Left", async () => {
    view = new SliderFixture();
    view.update(() => {
      view.host.direction.set("rtl");
      view.host.value.set(30);
    });
    view.holdCapture();
    const trackBox = view.track().getBoundingClientRect();
    const railBox = view.rail().getBoundingClientRect();
    const fillBox = view.fill().getBoundingClientRect();
    const thumbBox = view.thumb().getBoundingClientRect();
    const placed = [SliderFixture.center(thumbBox), fillBox.right, fillBox.left];
    view.thumb().focus();
    const keys = await view.pressAsync(["ArrowLeft", "ArrowRight", "ArrowRight", "ArrowUp", "ArrowDown"]);
    view.pointer("pointerdown", trackBox.right - trackBox.width * 0.2);
    const pressed = view.host.value();
    view.pointer("pointermove", trackBox.left + 1);
    const dragged = view.host.value();
    view.pointer("pointerup", trackBox.left + 1);

    AppearanceFixture.expectPixels(Number(placed[0]), trackBox.right - trackBox.width * 0.3);
    AppearanceFixture.expectPixels(Number(placed[1]), railBox.right);
    AppearanceFixture.expectPixels(Number(placed[2]), Number(placed[0]));
    expect([keys, pressed, dragged]).toEqual([[35, 30, 25, 30, 25], 20, 100]);
  });

  it("works as a signal forms control, showing and setting its field's value and taking its range from the field's min and max rules and its disabled state", async () => {
    AppearanceFixture.apply();
    const formFixture = TestBed.createComponent(SliderFormHostComponent);
    formFixture.detectChanges();
    const root = DomFixture.host(formFixture);
    const formThumb = DomFixture.one(root, "[role=slider]");
    const shown = ["aria-valuenow", "aria-valuemin", "aria-valuemax"].map(t => formThumb.getAttribute(t));

    formThumb.focus();
    await userEvent.keyboard("{ArrowRight}");
    formFixture.detectChanges();
    const moved = formFixture.componentInstance.model().opacity;
    formFixture.componentInstance.model.update(t => ({ ...t, locked: true }));
    formFixture.detectChanges();

    expect([shown, moved, formThumb.getAttribute("aria-disabled")]).toEqual([["30", "10", "90"], 31, "true"]);
  });

  it("marks its signal forms field touched once the focus leaves it, and not while a key moves it", async () => {
    AppearanceFixture.apply();
    const formFixture = TestBed.createComponent(SliderFormHostComponent);
    formFixture.detectChanges();
    const root = DomFixture.host(formFixture);
    const field = formFixture.componentInstance.settings.opacity;

    DomFixture.one(root, "[role=slider]").focus();
    await userEvent.keyboard("{ArrowRight}");
    formFixture.detectChanges();
    const moving = field().touched();
    await userEvent.tab();
    formFixture.detectChanges();

    expect([moving, field().touched(), document.activeElement?.textContent]).toEqual([false, true, "After"]);
  });
});
