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
import type { IconName } from "../../../../src/app/models/icon-name";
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

class Point {
  public readonly x: number;
  public readonly y: number;

  public constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
}

class CloseMarkCase {
  public readonly glyph: IconName | null;
  public readonly size: number;

  public constructor(glyph: IconName | null, size: number) {
    this.glyph = glyph;
    this.size = size;
  }
}

class RevealCase {
  public readonly reveal: "hover" | "focus";
  public readonly selected: boolean;

  public constructor(reveal: "hover" | "focus", selected: boolean) {
    this.reveal = reveal;
    this.selected = selected;
  }
}

describe("TabComponent's marker", () => {
  let fixture: ComponentFixture<TabHostComponent>;
  let host: TabHostComponent;
  const unsaved = new TabMarker(null, "Unsaved changes", TabMarkerTone.Accent, TabMarkerPlacement.Close);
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
  const centre = (element: Element): Point => {
    const box = element.getBoundingClientRect();
    return new Point(box.left + box.width / 2, box.top + box.height / 2);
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
        it(`fills a ${tone} dot in the ${placement} place with ${key}, at least 3:1 against the window, the panel, a hovered and a selected tab, in ${mode} mode`, () => {
          render(t => t.marker.set(new TabMarker(null, "Unsaved changes", tone, placement)), mode);
          const dot = part(".nol-tab-dot");
          const look = getComputedStyle(dot);
          const contrasts = ["window", "panel", "hover", "selected"].map(t => AppearanceFixture.contrast(look.borderTopColor, color(mode, t)));

          expect([look.color, look.borderTopColor, dot.classList.contains("nol-tab-close-marker"), contrasts.every(t => t >= 3)])
            .toEqual([color(mode, key), color(mode, key), placement === TabMarkerPlacement.Close, true]);
        });

  for (const mode of AppearanceFixture.modes)
    it(`draws a glyph marker of a tone in its color, in ${mode} mode`, () => {
      render(t => t.marker.set(new TabMarker("warning", "Conflicts", TabMarkerTone.Warning, TabMarkerPlacement.Close)), mode);
      const marker = part(".nol-tab-marker");

      expect([marker.textContent, marker.classList.contains("material-symbols-rounded"), tab().querySelector(".nol-tab-dot"), getComputedStyle(marker).color])
        .toEqual(["warning", true, null, color(mode, "warning")]);
    });

  for (const selected of [false, true])
    it(`draws a toned glyph and dot in either place in the tab's text color under forced colors, ${selected ? "selected" : "not selected"}`, async () => {
      await ForcedColorsFixture.activateAsync();
      render(t => {
        t.marker.set(new TabMarker("warning", "Conflicts", TabMarkerTone.Warning));
        t.selected.set(selected);
      });
      const text = getComputedStyle(part(".nol-tab-pill")).color;
      const glyph = getComputedStyle(part(".nol-tab-marker")).color;
      update(() => host.marker.set(new TabMarker(null, "Unsaved changes", TabMarkerTone.Danger, TabMarkerPlacement.Close)));

      expect([glyph, getComputedStyle(part(".nol-tab-close-marker")).borderTopColor]).toEqual([text, text]);
    });

  for (const mode of AppearanceFixture.modes)
    it(`fills a dot 0.5rem round at the start, centred on the label's line and 0.375rem before the icon, in ${mode} mode`, () => {
      render(t => t.marker.set(new TabMarker(null, "Unsaved changes")), mode);
      const dot = part(".nol-tab-dot");
      const box = dot.getBoundingClientRect();

      expect([box.width, box.height, getComputedStyle(dot).borderTopLeftRadius, dot.textContent?.trim()]).toEqual([pixels(0.5), pixels(0.5), "50%", ""]);
      AppearanceFixture.expectPixels(part(".nol-tab-icon").getBoundingClientRect().left - box.right, pixels(0.375));
      AppearanceFixture.expectPixels(centre(dot).y, centre(part(".nol-tab-label")).y);
    });

  for (const mode of AppearanceFixture.modes)
    for (const { glyph, size } of [new CloseMarkCase(null, 0.5), new CloseMarkCase("fiber_manual_record", 0.875)])
      for (const selected of [false, true])
        it(`draws a close marker ${glyph ?? "dot"} ${size}rem square centred where the close glyph is, keeping the tab's width at rest and on hover, ${selected ? "selected" : "not selected"}, in ${mode} mode`, async () => {
          render(t => t.selected.set(selected), mode);
          const plain = tab().getBoundingClientRect().width;
          update(() => host.marker.set(new TabMarker(glyph, "Unsaved changes", TabMarkerTone.Accent, TabMarkerPlacement.Close)));
          const marker = part(".nol-tab-close-marker");
          const box = marker.getBoundingClientRect();
          const marked = tab().getBoundingClientRect().width;
          await userEvent.hover(tab());
          const markerCentre = centre(marker);
          const glyphCentre = centre(part(".nol-tab-close > span"));

          expect([marker.textContent?.trim(), box.width, box.height, marker.getAttribute("aria-hidden"), tab().querySelector(".nol-tab-pill > .nol-tab-marker")])
            .toEqual([glyph ?? "", pixels(size), pixels(size), "true", null]);
          AppearanceFixture.expectPixels(markerCentre.x, glyphCentre.x);
          AppearanceFixture.expectPixels(markerCentre.y, glyphCentre.y);
          for (const width of [marked, tab().getBoundingClientRect().width])
            AppearanceFixture.expectPixels(width, plain);
        });

  for (const { reveal, selected } of [new RevealCase("hover", false), new RevealCase("hover", true), new RevealCase("focus", true)])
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
