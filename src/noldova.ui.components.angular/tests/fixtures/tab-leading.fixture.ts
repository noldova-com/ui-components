/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { ThemeMode } from "../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../src/app/models/default-theme";
import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "./dom-change.fixture";
import { DomFixture } from "./dom.fixture";
import { TabLeadingHostComponent } from "./tab-leading-host.component";

export class TabLeadingFixture {
  public readonly fixture: ComponentFixture<TabLeadingHostComponent>;
  public readonly host: TabLeadingHostComponent;

  private constructor(fixture: ComponentFixture<TabLeadingHostComponent>) {
    this.fixture = fixture;
    this.host = fixture.componentInstance;
  }

  public static render(change: (host: TabLeadingHostComponent) => void, mode: ThemeMode = ThemeMode.Light): TabLeadingFixture {
    AppearanceFixture.apply(DefaultTheme.theme, mode);
    const shown = new TabLeadingFixture(TestBed.createComponent(TabLeadingHostComponent));
    change(shown.host);
    shown.fixture.detectChanges();
    return shown;
  }

  public static pixels(rem: number): number {
    return AppearanceFixture.toPixels(rem);
  }

  public static middle(element: Element): number {
    const box = element.getBoundingClientRect();
    return box.top + box.height / 2;
  }

  public static color(mode: ThemeMode, key: string): string {
    return AppearanceFixture.readColor(DefaultTheme.theme, mode, key);
  }

  public static isShown(element: HTMLElement): boolean {
    return getComputedStyle(element).visibility === "visible";
  }

  public update(change: () => void): void {
    change();
    this.fixture.detectChanges();
  }

  public tabs(): HTMLElement[] {
    return [...DomFixture.host(this.fixture).querySelectorAll<HTMLElement>("nol-tab")];
  }

  public tab(): HTMLElement {
    return DomFixture.one(DomFixture.host(this.fixture), "nol-tab");
  }

  public part(selector: string): HTMLElement {
    return DomFixture.one(this.tab(), selector);
  }

  public maybe(selector: string): HTMLElement | null {
    return this.tab().querySelector<HTMLElement>(selector);
  }

  public dotPlace(): readonly number[] {
    const box = this.part(".nol-tab-leading.nol-tab-work-dot").getBoundingClientRect();
    const label = this.part(".nol-tab-label").getBoundingClientRect();
    return [box.left, box.top, box.width, box.height, label.left];
  }

  public spinnerRing(leading: boolean): CSSStyleDeclaration {
    return getComputedStyle(this.part(`${leading ? ".nol-tab-leading-spinner" : ".nol-tab-spinner"} .nol-spinner-ring`));
  }

  public spinnerSides(): readonly string[] {
    const ring = this.spinnerRing(true);
    return [ring.animationName, ring.borderTopColor, ring.borderRightColor, ring.borderBottomColor, ring.borderLeftColor];
  }

  public async loadedAsync(): Promise<void> {
    await DomChangeFixture.untilAsync(() => expect(this.part(".nol-tab-image").classList.contains("nol-tab-image-loaded")).toBe(true));
    this.fixture.detectChanges();
  }
}
