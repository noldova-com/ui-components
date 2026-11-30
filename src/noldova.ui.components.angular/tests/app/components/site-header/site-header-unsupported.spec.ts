/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { SiteHeaderComponent } from "../../../../src/app/components/site-header/site-header.component";
import { SiteWordmarkSize } from "../../../../src/app/enums/site-wordmark-size";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { ResizeTokens } from "../../../../src/app/models/resize-tokens";
import { SiteLink } from "../../../../src/app/models/site-link";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { RecordingResizeObserversFixture } from "../../../fixtures/recording-resize-observers.fixture";

const ratio = 1311.818 / 197.396;

@Component({
  imports: [SiteHeaderComponent],
  template: `<nol-site-header [wordmark]="wordmark" [wordmarkRatio]="ratio" [wordmarkSize]="size" [links]="links" [downloadHref]="null" />`
})
class SiteHeaderUnsupportedHostComponent {
  public readonly wordmark: string = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${ratio * 200} 200'%3E%3Crect width='${ratio * 200}' height='200'/%3E%3C/svg%3E`;
  public readonly ratio: number = ratio;
  public readonly size: SiteWordmarkSize = SiteWordmarkSize.Small;
  public readonly links: readonly SiteLink[] = ["Products", "Enterprise", "Documentation", "Customers", "About", "Contact"].map(t => new SiteLink(t, `#${t.toLowerCase()}`));
}

describe("SiteHeaderComponent without checkVisibility", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    AppearanceFixture.reset();
  });

  it("draws the menu at 768 pixels in a browser without checkVisibility, as Safari before 17.4, with no error", async () => {
    const check = vi.spyOn(Element.prototype, "checkVisibility").mockImplementation(() => {
      throw new TypeError("checkVisibility is not a function");
    });
    const observers = new RecordingResizeObserversFixture();
    TestBed.configureTestingModule({ providers: [{ provide: ResizeTokens.observers, useValue: observers }] });
    AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light);
    const fixture = TestBed.createComponent(SiteHeaderUnsupportedHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const header = DomFixture.one(DomFixture.host(fixture), "nol-site-header");
    header.style.setProperty("width", "768px");
    observers.notify([]);

    expect([header.classList.contains("nol-site-header-collapsed"), check.mock.calls.length]).toEqual([true, 0]);
  });
});
