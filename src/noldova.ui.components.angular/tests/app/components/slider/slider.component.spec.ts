/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { FormField, disabled, form, max, min } from "@angular/forms/signals";
import { userEvent } from "vitest/browser";

import { SliderComponent } from "../../../../src/app/components/slider/slider.component";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import type { Theme } from "../../../../src/app/models/theme";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";

@Component({
  imports: [SliderComponent],
  template: `
    <button type="button" class="before">Before</button>
    <div style="width: 20rem">
      <nol-slider label="Background opacity" [min]="min()" [max]="max()" [step]="step()" [disabled]="disabled()" [format]="format()" [(value)]="value"
        (touch)="touches = touches + 1" />
    </div>
    <button type="button" class="after">After</button>
  `
})
class SliderHostComponent {
  public readonly value = signal(50);
  public readonly min = signal(0);
  public readonly max = signal(100);
  public readonly step = signal(5);
  public readonly disabled = signal(false);
  public readonly format = signal<((value: number) => string) | null>(null);
  public touches: number = 0;
}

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
  let fixture: ComponentFixture<SliderHostComponent>;
  let host: SliderHostComponent;

  function render(theme: Theme = DefaultTheme.theme, mode: ThemeMode = ThemeMode.Light): void {
    AppearanceFixture.apply(theme, mode);
    fixture = TestBed.createComponent(SliderHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  }

  function update(change: () => void): void {
    change();
    fixture.detectChanges();
  }

  const slider = (): HTMLElement => DomFixture.one(DomFixture.host(fixture), "nol-slider");
  const thumb = (): HTMLElement => DomFixture.one(slider(), "[role=slider]");
  const track = (): HTMLElement => DomFixture.one(slider(), ".nol-slider-track");
  const rail = (): HTMLElement => DomFixture.one(slider(), ".nol-slider-rail");
  const fill = (): HTMLElement => DomFixture.one(slider(), ".nol-slider-fill");
  const shownText = (): HTMLElement => DomFixture.one(slider(), ".nol-slider-text");
  const value = (): HTMLElement => DomFixture.one(slider(), ".nol-slider-value");
  const center = (box: DOMRect): number => box.left + box.width / 2;
  const middle = (box: DOMRect): number => box.top + box.height / 2;
  const state = (): readonly (string | null)[] => [thumb().getAttribute("aria-valuenow"), thumb().getAttribute("aria-valuetext"), shownText().textContent.trim()];

  function pointer(target: HTMLElement, type: string, x: number, button: number = 0): PointerEvent {
    const box = target.getBoundingClientRect();
    const event = new PointerEvent(type, { button, buttons: 1, clientX: x, clientY: middle(box), pointerId: 7, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  }

  function holdCapture(target: HTMLElement): void {
    const held = new Set<number>();
    vi.spyOn(target, "setPointerCapture").mockImplementation(t => void held.add(t));
    vi.spyOn(target, "hasPointerCapture").mockImplementation(t => held.has(t));
    vi.spyOn(target, "releasePointerCapture").mockImplementation(t => void held.delete(t));
  }

  async function pressAsync(keys: readonly string[]): Promise<readonly number[]> {
    const values: number[] = [];
    for (const key of keys) {
      await userEvent.keyboard(`{${key}}`);
      fixture.detectChanges();
      values.push(host.value());
    }
    return values;
  }

  it("is a thumb with the slider role, named by its label, carrying its range, its value and the value's text, which also shows beside the track", () => {
    render();
    const attributes = ["role", "aria-label", "aria-valuemin", "aria-valuemax", "aria-valuenow", "aria-valuetext", "tabindex"].map(t => thumb().getAttribute(t));

    expect(attributes).toEqual(["slider", "Background opacity", "0", "100", "50", "50", "0"]);
    expect(shownText().textContent.trim()).toBe("50");
    expect(value().getAttribute("aria-hidden")).toBe("true");
  });

  it("writes its value with the format it is given, beside the track and as the thumb's value text", () => {
    render();
    update(() => host.format.set(t => `${t}%`));

    expect(state()).toEqual(["50", "50%", "50%"]);
  });

  it("moves by a step on the arrow keys, by ten steps on Page Up and Page Down, and to its ends on Home and End, binding each value back to its owner", async () => {
    render();
    thumb().focus();

    expect(await pressAsync(["ArrowRight", "ArrowUp", "ArrowLeft", "ArrowDown", "PageUp", "PageDown", "Home", "End"])).toEqual([55, 60, 55, 50, 100, 50, 0, 100]);
    expect(state()).toEqual(["100", "100", "100"]);
  });

  it("stops at its ends, so a key past an end leaves the value there", async () => {
    render();
    update(() => host.value.set(95));
    thumb().focus();

    expect(await pressAsync(["PageUp", "ArrowRight", "End", "Home", "PageDown", "ArrowLeft"])).toEqual([100, 100, 100, 0, 0, 0]);
  });

  it("takes the keys it uses from the page, and leaves Tab and other keys alone", () => {
    render();
    const keys = ["ArrowRight", "PageUp", "Home", "Tab", "a"].map(key => {
      const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
      thumb().dispatchEvent(event);
      return event.defaultPrevented;
    });

    expect(keys).toEqual([true, true, true, false, false]);
  });

  it("shows a value off its steps or out of its range at the nearest step within it, and reports one only once it moves", async () => {
    render();
    const shown: (string | null)[] = [];
    for (const given of [37, 38, 103, -4, Number.NaN]) {
      update(() => host.value.set(given));
      shown.push(thumb().getAttribute("aria-valuenow"));
    }
    update(() => host.value.set(37));
    thumb().focus();
    const moved = await pressAsync(["ArrowRight"]);

    expect(shown).toEqual(["35", "40", "100", "0", "0"]);
    expect(moved).toEqual([40]);
  });

  it("ends its track at the last step below a maximum that falls between steps", async () => {
    render();
    update(() => {
      host.max.set(10);
      host.step.set(3);
      host.value.set(0);
    });
    thumb().focus();
    const values = await pressAsync(["End", "ArrowLeft"]);

    expect([thumb().getAttribute("aria-valuemax"), values]).toEqual(["9", [9, 6]]);
    AppearanceFixture.expectPixels(center(thumb().getBoundingClientRect()), center(track().getBoundingClientRect()) + track().getBoundingClientRect().width * (6 / 9 - 0.5));
  });

  it("keeps decimal steps exact and writes as many decimals as its step has", async () => {
    render();
    update(() => {
      host.min.set(0);
      host.max.set(1);
      host.step.set(0.1);
      host.value.set(0.2);
    });
    thumb().focus();

    expect(await pressAsync(["ArrowRight", "ArrowRight", "PageDown"])).toEqual([0.3, 0.4, 0]);
    update(() => host.value.set(0.7));
    expect(state()).toEqual(["0.7", "0.7", "0.7"]);
  });

  it("puts the thumb at the track's start and moves nowhere when the range is empty", async () => {
    render();
    update(() => {
      host.min.set(40);
      host.max.set(40);
      host.value.set(40);
    });
    thumb().focus();
    const values = await pressAsync(["ArrowRight", "End"]);

    expect([values, thumb().getAttribute("aria-valuemin"), thumb().getAttribute("aria-valuemax")]).toEqual([[40, 40], "40", "40"]);
    AppearanceFixture.expectPixels(center(thumb().getBoundingClientRect()), track().getBoundingClientRect().left);
  });

  it("counts a step that is not a positive number as 1", async () => {
    render();
    update(() => host.step.set(0));
    thumb().focus();

    expect(await pressAsync(["ArrowRight", "ArrowLeft"])).toEqual([51, 50]);
  });

  it("moves the thumb to a primary press on its track, focusing it, follows the drag to both ends and past them, snapping to steps, and stops at the release", () => {
    render();
    holdCapture(track());
    const box = track().getBoundingClientRect();

    pointer(track(), "pointerdown", box.left + box.width * 0.3, 2);
    const ignored = [host.value(), document.activeElement === thumb()];
    pointer(track(), "pointerdown", box.left + box.width * 0.31);
    const pressed = [host.value(), document.activeElement === thumb()];
    pointer(track(), "pointermove", Math.max(box.left - 40, 1));
    const start = [host.value(), center(thumb().getBoundingClientRect())];
    pointer(track(), "pointermove", box.right + 40);
    const end = [host.value(), center(thumb().getBoundingClientRect())];
    pointer(track(), "pointermove", box.left + box.width * 0.62);
    const snapped = host.value();
    pointer(track(), "pointerup", box.left + box.width * 0.62);
    pointer(track(), "pointermove", box.left + box.width * 0.1);

    expect([ignored, pressed, start[0], end[0], snapped, host.value()]).toEqual([[50, false], [30, true], 0, 100, 60, 60]);
    AppearanceFixture.expectPixels(Number(start[1]), box.left);
    AppearanceFixture.expectPixels(Number(end[1]), box.right);
  });

  it("changes nothing on keys or the pointer while disabled, staying focusable and marked disabled, dimmed and without the pointer cursor", async () => {
    render();
    update(() => host.disabled.set(true));
    holdCapture(track());
    thumb().focus();
    const keys = await pressAsync(["ArrowRight", "End"]);
    const box = track().getBoundingClientRect();
    pointer(track(), "pointerdown", box.left);

    expect([keys, host.value(), thumb().getAttribute("aria-disabled"), thumb().tabIndex, document.activeElement === thumb()]).toEqual([[50, 50], 50, "true", 0, true]);
    expect([getComputedStyle(track()).opacity, getComputedStyle(value()).opacity, getComputedStyle(track()).cursor]).toEqual(["0.5", "0.5", "default"]);
  });

  it("reports a touch when the focus leaves it, for nothing or for another element", async () => {
    render();
    thumb().focus();
    await pressAsync(["ArrowRight"]);
    const moving = host.touches;
    await userEvent.tab();
    fixture.detectChanges();

    expect([moving, host.touches, document.activeElement?.textContent]).toEqual([0, 1, "After"]);
  });

  it("keeps the track's length while its value changes, holding the room of its widest text", () => {
    render();
    update(() => host.format.set(t => `${t}%`));
    const widths: number[] = [];
    for (const given of [0, 5, 100]) {
      update(() => host.value.set(given));
      widths.push(track().getBoundingClientRect().width);
    }

    expect(widths).toEqual([DomFixture.at(widths, 0), DomFixture.at(widths, 0), DomFixture.at(widths, 0)]);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`draws a round thumb of the color slider's height on a rail of the meter's height centred on it, filled in the accent to the thumb's center, and its text the meter's gap after the track, in the ${theme.id} theme in ${mode} mode`, () => {
        render(theme, mode);
        update(() => host.value.set(30));
        const size = AppearanceFixture.measureLook("color-slider-height");
        const thumbBox = thumb().getBoundingClientRect();
        const trackBox = track().getBoundingClientRect();
        const railBox = rail().getBoundingClientRect();
        const fillBox = fill().getBoundingClientRect();
        const sliderBox = slider().getBoundingClientRect();

        AppearanceFixture.expectPixels(thumbBox.width, size);
        AppearanceFixture.expectPixels(thumbBox.height, size);
        expect(getComputedStyle(thumb()).borderRadius).toBe("50%");
        AppearanceFixture.expectPixels(center(thumbBox), trackBox.left + trackBox.width * 0.3);
        AppearanceFixture.expectPixels(middle(thumbBox), middle(railBox));
        AppearanceFixture.expectPixels(railBox.height, AppearanceFixture.measureLook("meter-height"));
        AppearanceFixture.expectPixels(railBox.left, sliderBox.left);
        AppearanceFixture.expectPixels(trackBox.left - railBox.left, size / 2);
        AppearanceFixture.expectPixels(fillBox.left, railBox.left);
        AppearanceFixture.expectPixels(fillBox.right, center(thumbBox));
        AppearanceFixture.expectPixels(value().getBoundingClientRect().left - railBox.right, AppearanceFixture.measureLook("meter-gap"));
        AppearanceFixture.expectPixels(value().getBoundingClientRect().right, sliderBox.right);
        expect([getComputedStyle(fill()).backgroundColor, getComputedStyle(thumb()).backgroundColor]).toEqual([
          AppearanceFixture.readColor(theme, mode, "accent"), AppearanceFixture.readColor(theme, mode, "accent")]);
        expect(getComputedStyle(value()).color).toBe(AppearanceFixture.readColor(theme, mode, "text-muted"));
      });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`takes presses on a track the toolbar button's height, fills the thumb in the button hover color under the pointer and while pressed, ringing it in the accent while pressed, in the ${theme.id} theme in ${mode} mode`, () => {
        render(theme, mode);
        holdCapture(track());
        const box = track().getBoundingClientRect();
        const look = (): readonly string[] => [getComputedStyle(thumb()).backgroundColor, getComputedStyle(thumb()).boxShadow];
        const rest = look();
        thumb().setAttribute("data-nol-state", "Hover");
        const hovered = look();
        thumb().removeAttribute("data-nol-state");
        pointer(track(), "pointerdown", box.left + box.width / 2);
        const pressed = look();
        pointer(track(), "pointerup", box.left + box.width / 2);
        const released = look();
        update(() => host.disabled.set(true));
        thumb().setAttribute("data-nol-state", "Hover");
        const disabledHover = look();
        const hover = AppearanceFixture.readColor(theme, mode, "button-hover");
        const accent = AppearanceFixture.readColor(theme, mode, "accent");
        const strong = AppearanceFixture.readColor(theme, mode, "text-strong");
        const line = `0px 0px 0px ${AppearanceFixture.measureLook("border-width")}px`;

        AppearanceFixture.expectPixels(box.height, AppearanceFixture.measureLook("toolbar-button"));
        expect(box.height).toBeGreaterThanOrEqual(AppearanceFixture.toPixels(1.5));
        expect([rest, hovered, pressed, released, disabledHover]).toEqual([[accent, `${strong} ${line}`], [hover, `${strong} ${line}`], [hover, `${accent} ${line}`],
          [accent, `${strong} ${line}`], [accent, `${strong} ${line}`]]);
      });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`outlines the keyboard focus in the accent, two border widths wide, just outside the thumb's outer line, in the ${theme.id} theme in ${mode} mode`, () => {
        render(theme, mode);
        const outline = (): readonly (string | number)[] => {
          const style = getComputedStyle(thumb());
          return [style.outlineStyle, style.outlineColor, Number.parseFloat(style.outlineWidth), Number.parseFloat(style.outlineOffset)];
        };
        const rest = outline();
        thumb().setAttribute("data-nol-state", "Focus");
        const width = AppearanceFixture.measureLook("border-width");

        expect(rest[0]).toBe("none");
        expect(outline()).toEqual(["solid", AppearanceFixture.readColor(theme, mode, "accent"), width * 2, width]);
      });

  for (const mode of AppearanceFixture.modes)
    it(`draws the rail's outline, the fill and the thumb in CanvasText, the focus outline in Highlight, and a hovered thumb's dashed outline in Highlight, as every hovered control's, and a disabled fill and thumb in GrayText, under forced colors in ${mode} mode`, async () => {
      render(DefaultTheme.theme, mode);
      await ForcedColorsFixture.activateAsync();
      try {
        thumb().setAttribute("data-nol-state", "Focus");
        const width = AppearanceFixture.measureLook("border-width") * 2;
        const railStyle = getComputedStyle(rail());
        const focused = getComputedStyle(thumb());
        const looks = [railStyle.outlineColor, getComputedStyle(fill()).backgroundColor, focused.backgroundColor, focused.outlineColor, Number.parseFloat(focused.outlineWidth)];
        thumb().setAttribute("data-nol-state", "Hover");
        const hoveredStyle = getComputedStyle(thumb());
        const hovered = [hoveredStyle.backgroundColor, hoveredStyle.outlineStyle, hoveredStyle.outlineColor, Number.parseFloat(hoveredStyle.outlineWidth)];
        update(() => host.disabled.set(true));

        expect(looks).toEqual([ForcedColorsFixture.resolve("CanvasText"), ForcedColorsFixture.resolve("CanvasText"), ForcedColorsFixture.resolve("CanvasText"),
          ForcedColorsFixture.resolve("Highlight"), width]);
        expect(hovered).toEqual([ForcedColorsFixture.resolve("CanvasText"), "dashed", ForcedColorsFixture.resolve("Highlight"), width / 2]);
        expect([getComputedStyle(fill()).backgroundColor, getComputedStyle(thumb()).backgroundColor]).toEqual([ForcedColorsFixture.resolve("GrayText"), ForcedColorsFixture.resolve("GrayText")]);
      } finally {
        await ForcedColorsFixture.resetAsync();
      }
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
