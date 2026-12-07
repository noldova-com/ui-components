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
import type { Theme } from "../../src/app/models/theme";
import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { DomFixture } from "./dom.fixture";
import { TabActionHostComponent } from "./tab-action-host.component";

export class TabActionFixture {
  private readonly host: HTMLElement;

  private constructor(fixture: ComponentFixture<TabActionHostComponent>) {
    this.host = DomFixture.host(fixture);
  }

  public static render(mode: ThemeMode = ThemeMode.Light, theme: Theme = DefaultTheme.theme): TabActionFixture {
    AppearanceFixture.apply(theme, mode);
    const fixture: ComponentFixture<TabActionHostComponent> = TestBed.createComponent(TabActionHostComponent);
    fixture.detectChanges();
    return new TabActionFixture(fixture);
  }

  public element(selector: string): HTMLElement {
    return DomFixture.one(this.host, selector);
  }

  public button(name: string): HTMLElement {
    return this.element(`button.${name}`);
  }

  public close(): HTMLElement {
    return this.element(".nol-tab-close");
  }

  public fill(target: HTMLElement): CSSStyleDeclaration {
    return getComputedStyle(target, "::before");
  }

  public slot(): DOMRect {
    return this.element(".nol-tab-action").getBoundingClientRect();
  }
}
