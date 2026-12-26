/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { userEvent } from "vitest/browser";

import { SliderComponent } from "../../src/app/components/slider/slider.component";
import { ThemeMode } from "../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../src/app/models/default-theme";
import type { Theme } from "../../src/app/models/theme";
import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { DomFixture } from "./dom.fixture";
import { SliderHostComponent } from "./slider-host.component";

export class SliderFixture {
  private static readonly POINTER_ID: number = 7;

  public readonly fixture: ComponentFixture<SliderHostComponent>;
  public readonly host: SliderHostComponent;

  public constructor(theme: Theme = DefaultTheme.theme, mode: ThemeMode = ThemeMode.Light) {
    AppearanceFixture.apply(theme, mode);
    this.fixture = TestBed.createComponent(SliderHostComponent);
    this.host = this.fixture.componentInstance;
    this.fixture.detectChanges();
  }

  public component(): SliderComponent {
    return this.fixture.debugElement.query(By.directive(SliderComponent)).injector.get(SliderComponent);
  }

  public slider(): HTMLElement {
    return DomFixture.one(DomFixture.host(this.fixture), "nol-slider");
  }

  public thumb(): HTMLElement {
    return DomFixture.one(this.slider(), "[role=slider]");
  }

  public track(): HTMLElement {
    return DomFixture.one(this.slider(), ".nol-slider-track");
  }

  public rail(): HTMLElement {
    return DomFixture.one(this.slider(), ".nol-slider-rail");
  }

  public fill(): HTMLElement {
    return DomFixture.one(this.slider(), ".nol-slider-fill");
  }

  public shownText(): HTMLElement {
    return DomFixture.one(this.slider(), ".nol-slider-text");
  }

  public valueText(): HTMLElement {
    return DomFixture.one(this.slider(), ".nol-slider-value");
  }

  public state(): readonly (string | null)[] {
    const thumb = this.thumb();
    return [thumb.getAttribute("aria-valuenow"), thumb.getAttribute("aria-valuetext"), this.shownText().textContent.trim()];
  }

  // The thumb's fill, its ring and its outer line.
  public thumbLook(): readonly string[] {
    const style = getComputedStyle(this.thumb());
    return [style.backgroundColor, style.borderTopColor, style.boxShadow];
  }

  public thumbRing(): string {
    return getComputedStyle(this.thumb()).borderTopColor;
  }

  public thumbOutline(): readonly (string | number)[] {
    const style = getComputedStyle(this.thumb());
    return [style.outlineStyle, style.outlineColor, Number.parseFloat(style.outlineWidth), Number.parseFloat(style.outlineOffset)];
  }

  // The thumb's outline, then its ring and its outer line, as forced colors draw the focus, the hover and a press.
  public thumbForcedLook(): readonly (string | number)[] {
    const style = getComputedStyle(this.thumb());
    return [style.outlineStyle, style.outlineColor, Number.parseFloat(style.outlineWidth), style.borderTopColor, style.boxShadow];
  }

  public update(change: () => void): void {
    change();
    this.fixture.detectChanges();
  }

  public pointer(type: string, x: number, button: number = 0): PointerEvent {
    const track = this.track();
    const event = new PointerEvent(type, { button, buttons: 1, clientX: x, clientY: SliderFixture.middle(track.getBoundingClientRect()), pointerId: SliderFixture.POINTER_ID,
      bubbles: true, cancelable: true });
    track.dispatchEvent(event);
    this.fixture.detectChanges();
    return event;
  }

  public holdCapture(): void {
    const track = this.track();
    const held = new Set<number>();
    vi.spyOn(track, "setPointerCapture").mockImplementation(t => void held.add(t));
    vi.spyOn(track, "hasPointerCapture").mockImplementation(t => held.has(t));
    vi.spyOn(track, "releasePointerCapture").mockImplementation(t => void held.delete(t));
  }

  public async pressAsync(keys: readonly string[]): Promise<readonly number[]> {
    const values: number[] = [];
    for (const key of keys) {
      await userEvent.keyboard(`{${key}}`);
      this.fixture.detectChanges();
      values.push(this.host.value());
    }
    return values;
  }

  public static valueTexts(thumbs: readonly HTMLElement[]): string[] {
    return thumbs.map(t => t.getAttribute("aria-valuetext") ?? "");
  }

  public static center(box: DOMRect): number {
    return box.left + box.width / 2;
  }

  public static middle(box: DOMRect): number {
    return box.top + box.height / 2;
  }
}
