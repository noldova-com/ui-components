/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT, Injector, type Provider } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { type Route, Router, provideRouter, withComponentInputBinding } from "@angular/router";
import { page } from "vitest/browser";

import "@noldova/context.core";

import type { ThemeMode } from "../../src/app/enums/theme-mode";
import { provideMarkdown } from "../../src/app/services/provide-markdown";
import { SiteStageService } from "../../src/app/services/site-stage.service";
import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { DomFixture } from "./dom.fixture";
import { HangLimitFixture } from "./hang-limit.fixture";
import { SiteDocsHostComponent } from "./site-docs-host.component";
import { SiteDocsSampleFixture } from "./site-docs-sample.fixture";

export class SiteDocsFixture {
  public static readonly DESKTOP_WIDTH: number = 1280;
  public static readonly DESKTOP_HEIGHT: number = 800;
  public static readonly PHONE_WIDTH: number = 375;
  public static readonly PHONE_HEIGHT: number = 812;
  public static readonly SHORT_HEIGHT: number = 320;
  private static readonly MODE: string = "data-nol-theme-mode";
  public static readonly HEADER_HEIGHT: string = "--nol-site-docs-header-height";

  public static async renderAsync(url: string, routes: readonly Route[] = SiteDocsSampleFixture.ROUTES): Promise<ComponentFixture<SiteDocsHostComponent>> {
    window.scrollTo(0, 0);
    TestBed.configureTestingModule({ providers: [provideRouter([...routes], withComponentInputBinding()), provideMarkdown()] });
    const fixture = TestBed.createComponent(SiteDocsHostComponent);
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
    return fixture;
  }

  public static stageAt(hostname: string): Provider {
    const service = Injector.create({ providers: [{ provide: DOCUMENT, useValue: { defaultView: { location: { hostname } } } }, SiteStageService] }).get(SiteStageService);
    return { provide: SiteStageService, useValue: service };
  }

  public static byText(root: ParentNode, selector: string, text: string): HTMLElement {
    const element = DomFixture.all(root, selector).find(t => t.textContent.trim() === text);
    if (Object.isUndefined(element))
      throw new TypeError(`No ${selector} reads ${text}.`);
    return element;
  }

  public static rem(): number {
    return Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  }

  public static setMode(mode: ThemeMode): void {
    document.documentElement.setAttribute(SiteDocsFixture.MODE, mode);
  }

  public static async viewAsync(width: number, height: number): Promise<void> {
    await page.viewport(width, height);
  }

  public static async resetAsync(): Promise<void> {
    AppearanceFixture.reset();
    document.documentElement.removeAttribute(SiteDocsFixture.MODE);
    window.scrollTo(0, 0);
    await page.viewport(SiteDocsFixture.DESKTOP_WIDTH, SiteDocsFixture.DESKTOP_HEIGHT);
  }

  public static overflowWidth(): number {
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  }

  public static untilAsync<T>(check: () => T): Promise<T> {
    return vi.waitFor(check, HangLimitFixture.wait);
  }

  public static routedAsync(url: string): Promise<void> {
    return SiteDocsFixture.untilAsync(() => expect(TestBed.inject(Router).url).toBe(url));
  }
}
