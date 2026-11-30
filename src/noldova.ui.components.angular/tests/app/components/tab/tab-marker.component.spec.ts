/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { TabComponent } from "../../../../src/app/components/tab/tab.component";
import { TabMarkerPlacement } from "../../../../src/app/enums/tab-marker-placement";
import { TabMarkerTone } from "../../../../src/app/enums/tab-marker-tone";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { TabMarker } from "../../../../src/app/models/tab-marker";
import { TooltipFixture } from "../../../../src/testing/models/tooltip-fixture";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";

@Component({
  imports: [TabComponent],
  template: `
    <div role="tablist">
      <nol-tab label="Plans and pricing" icon="description" [selected]="selected()" [working]="working()" [closable]="closable()" [marker]="marker()" (close)="closes = closes + 1" />
    </div>
  `
})
class TabHostComponent {
  public readonly selected = signal(false);
  public readonly working = signal(false);
  public readonly closable = signal(true);
  public readonly marker = signal<TabMarker | null>(null);
  public closes: number = 0;
}

class ToneCase {
  public readonly tone: TabMarkerTone;
  public readonly key: string;

  public constructor(tone: TabMarkerTone, key: string) {
    this.tone = tone;
    this.key = key;
  }
}

describe("TabComponent's marker", () => {
  let fixture: ComponentFixture<TabHostComponent>;
  let host: TabHostComponent;
  const unsaved = new TabMarker("fiber_manual_record", "Unsaved changes", TabMarkerTone.Neutral, TabMarkerPlacement.Close);
  const tones = [new ToneCase(TabMarkerTone.Accent, "accent"), new ToneCase(TabMarkerTone.Neutral, "icon-color"), new ToneCase(TabMarkerTone.Warning, "warning"),
    new ToneCase(TabMarkerTone.Danger, "error")];

  beforeEach(() => TestBed.configureTestingModule({ providers: [TooltipFixture.atOnce] }));

  afterEach(async () => {
    (await AppearanceFixture.parkPointerAsync()).remove();
    AppearanceFixture.reset();
    await ForcedColorsFixture.resetAsync();
  });

  function render(change: (host: TabHostComponent) => void, mode: ThemeMode = ThemeMode.Light): void {
    AppearanceFixture.apply(DefaultTheme.theme, mode);
    fixture = TestBed.createComponent(TabHostComponent);
    host = fixture.componentInstance;
    change(host);
    fixture.detectChanges();
  }

  function update(change: () => void): void {
    change();
    fixture.detectChanges();
  }

  const tab = (): HTMLElement => DomFixture.one(DomFixture.host(fixture), "nol-tab");
  const part = (selector: string): HTMLElement => DomFixture.one(tab(), selector);
  const pixels = (rem: number): number => AppearanceFixture.toPixels(rem);
  const centre = (element: Element): readonly [number, number] => {
    const box = element.getBoundingClientRect();
    return [box.left + box.width / 2, box.top + box.height / 2];
  };
  const color = (mode: ThemeMode, key: string): string => AppearanceFixture.readColor(DefaultTheme.theme, mode, key);
  const isShown = (selector: string): boolean => getComputedStyle(part(selector)).visibility === "visible";
  const tooltip = (): string | undefined => document.querySelector(".cdk-overlay-container nol-tooltip")?.textContent?.trim();

  async function tooltipAsync(): Promise<string | undefined> {
    await DomChangeFixture.untilAsync(() => expect(tooltip()).toBeDefined());
    return tooltip();
  }

  for (const mode of AppearanceFixture.modes)
    for (const { tone, key } of tones)
      for (const placement of [TabMarkerPlacement.Start, TabMarkerPlacement.Close])
        it(`draws a ${tone} marker in the ${placement} place in ${key}, at least 3:1 against the window, the panel, a hovered and a selected tab, in ${mode} mode`, () => {
          render(t => t.marker.set(new TabMarker("fiber_manual_record", "Unsaved changes", tone, placement)), mode);
          const marker = part(".nol-tab-marker");
          const drawn = getComputedStyle(marker).color;
          const contrasts = ["window", "panel", "hover", "selected"].map(t => AppearanceFixture.contrast(drawn, color(mode, t)));

          expect([drawn, marker.classList.contains("nol-tab-close-marker"), contrasts.every(t => t >= 3)]).toEqual([color(mode, key), placement === TabMarkerPlacement.Close, true]);
        });

  for (const selected of [false, true])
    it(`draws a toned marker in either place in the tab's text color under forced colors, ${selected ? "selected" : "not selected"}`, async () => {
      await ForcedColorsFixture.activateAsync();
      render(t => {
        t.marker.set(new TabMarker("warning", "Conflicts", TabMarkerTone.Warning));
        t.selected.set(selected);
      });
      const text = getComputedStyle(part(".nol-tab-pill")).color;
      const start = getComputedStyle(part(".nol-tab-marker")).color;
      update(() => host.marker.set(new TabMarker("warning", "Conflicts", TabMarkerTone.Danger, TabMarkerPlacement.Close)));

      expect([start, getComputedStyle(part(".nol-tab-close-marker")).color]).toEqual([text, text]);
    });

  for (const mode of AppearanceFixture.modes)
    for (const selected of [false, true])
      it(`draws a close marker 0.875rem square centred where the close glyph is, keeping the tab's width at rest and on hover, ${selected ? "selected" : "not selected"}, in ${mode} mode`, async () => {
        render(t => t.selected.set(selected), mode);
        const plain = tab().getBoundingClientRect().width;
        update(() => host.marker.set(unsaved));
        const marker = part(".nol-tab-close-marker");
        const box = marker.getBoundingClientRect();
        const marked = tab().getBoundingClientRect().width;
        await userEvent.hover(tab());
        const glyph = part(".nol-tab-close > span");

        expect([marker.textContent, box.width, box.height, marker.getAttribute("aria-hidden"), tab().querySelector(".nol-tab-pill > .nol-tab-marker")])
          .toEqual(["fiber_manual_record", pixels(0.875), pixels(0.875), "true", null]);
        const [markerX, markerY] = centre(marker);
        const [glyphX, glyphY] = centre(glyph);
        AppearanceFixture.expectPixels(markerX, glyphX);
        AppearanceFixture.expectPixels(markerY, glyphY);
        for (const width of [marked, tab().getBoundingClientRect().width])
          AppearanceFixture.expectPixels(width, plain);
      });

  for (const [reveal, selected] of [["hover", false], ["hover", true], ["focus", true]] as const)
    it(`shows the close marker in place of the close button until ${reveal}, then the close button, which closes the tab, ${selected ? "selected" : "not selected"}`, async () => {
      render(t => {
        t.marker.set(unsaved);
        t.selected.set(selected);
      });
      const look = (): readonly boolean[] => [isShown(".nol-tab-close-marker"), isShown(".nol-tab-close")];
      const before = look();

      if (reveal === "hover")
        await userEvent.hover(tab());
      else
        await userEvent.keyboard("{Tab}");
      await DomChangeFixture.untilAsync(() => expect(look()).toEqual([false, true]));
      part(".nol-tab-close").click();

      expect([before, host.closes, reveal === "hover" || document.activeElement === tab()]).toEqual([[true, false], 1, true]);
    });

  it("names the close button and its tooltip for both the marker and the close, and the tab for the marker", async () => {
    render(t => t.marker.set(unsaved));
    await userEvent.hover(tab());
    await userEvent.hover(part(".nol-tab-close"));

    expect([await tooltipAsync(), part(".nol-tab-close").getAttribute("aria-label"), tab().getAttribute("aria-label")])
      .toEqual(["Unsaved changes. Close Plans and pricing", "Unsaved changes. Close Plans and pricing", "Plans and pricing, Unsaved changes"]);
  });

  it("keeps the close button's plain name and no tooltip of its own with a marker at the start", async () => {
    render(t => t.marker.set(new TabMarker("fiber_manual_record", "Unsaved changes")));
    await userEvent.hover(tab());
    await userEvent.hover(part(".nol-tab-close"));
    await DomChangeFixture.untilAsync(() => expect(isShown(".nol-tab-close")).toBe(true));

    expect([part(".nol-tab-close").getAttribute("aria-label"), tooltip(), tab().querySelector(".nol-tab-close-marker")]).toEqual(["Close Plans and pricing", undefined, null]);
  });

  it("keeps the close marker with its tooltip on hover when the tab cannot close, since no close button takes its place", async () => {
    render(t => {
      t.marker.set(unsaved);
      t.closable.set(false);
    });
    await userEvent.hover(part(".nol-tab-close-marker"));

    expect([await tooltipAsync(), isShown(".nol-tab-close-marker"), tab().querySelector(".nol-tab-close")]).toEqual(["Unsaved changes", true, null]);
  });

  it("shows a working tab's spinner in the action slot in place of the close marker", () => {
    render(t => {
      t.marker.set(unsaved);
      t.working.set(true);
    });

    expect([tab().querySelector(".nol-tab-close-marker"), isShown(".nol-tab-spinner"), tab().getAttribute("aria-label")]).toEqual([null, true, "Plans and pricing, Unsaved changes"]);
  });
});
