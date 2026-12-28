/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { PanelCardComponent } from "../../../../src/app/components/panel-card/panel-card.component";
import { PanelSurface } from "../../../../src/app/enums/panel-surface";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [PanelCardComponent],
  template: `
    <nol-panel-card class="panel"><p>Content</p></nol-panel-card>
    <nol-panel-card class="shell" [surface]="shellSurface">Dock</nol-panel-card>
    <nol-panel-card class="clear" [surface]="clearSurface">Strip</nol-panel-card>
  `
})
class PanelCardHostComponent {
  protected readonly shellSurface: PanelSurface = PanelSurface.Shell;
  protected readonly clearSurface: PanelSurface = PanelSurface.Clear;
}

describe("PanelCardComponent", () => {
  afterEach(() => AppearanceFixture.reset());

  function render(): readonly [HTMLElement, HTMLElement, HTMLElement] {
    const fixture = TestBed.createComponent(PanelCardHostComponent);
    fixture.detectChanges();
    const root: HTMLElement = DomFixture.host(fixture);
    return [
      root.querySelector<HTMLElement>("nol-panel-card.panel") ?? root,
      root.querySelector<HTMLElement>("nol-panel-card.shell") ?? root,
      root.querySelector<HTMLElement>("nol-panel-card.clear") ?? root
    ];
  }

  it("projects its content", () => {
    const [panel, shell, clear] = render();

    expect(panel.textContent).toBe("Content");
    expect(shell.textContent).toBe("Dock");
    expect(clear.textContent).toBe("Strip");
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`takes its surfaces, border and radius from the ${theme.id} theme in ${mode} mode`, () => {
        AppearanceFixture.apply(theme, mode);

        const [panel, shell] = render().map(t => getComputedStyle(t));

        expect(panel?.backgroundColor).toBe(AppearanceFixture.readColor(theme, mode, "panel"));
        expect(shell?.backgroundColor).toBe(AppearanceFixture.readColor(theme, mode, "window"));
        expect(panel?.borderTopColor).toBe(AppearanceFixture.readColor(theme, mode, "card-border"));
        expect(panel?.color).toBe(AppearanceFixture.readColor(theme, mode, "text"));
        AppearanceFixture.expectLook(panel?.borderTopWidth ?? "", theme, "border-width", "border-top-width");
        AppearanceFixture.expectLook(panel?.borderTopLeftRadius ?? "", theme, "radius-large", "border-top-left-radius");
      });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`paints no background on a clear surface and keeps the rest of its look in the ${theme.id} theme in ${mode} mode`, () => {
        AppearanceFixture.apply(theme, mode);

        const [panel, , clear] = render().map(t => getComputedStyle(t));

        expect(clear?.backgroundColor).toBe("rgba(0, 0, 0, 0)");
        for (const property of ["border-top-width", "border-top-color", "border-top-left-radius", "color", "overflow-x"])
          expect(clear?.getPropertyValue(property), property).toBe(panel?.getPropertyValue(property));
      });

  for (const panelSize of AppearanceFixture.panelSizes)
    it(`scales its radius with panel size ${panelSize} while its border keeps one pixel`, () => {
      AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light, panelSize);

      const [panel] = render().map(t => getComputedStyle(t));

      AppearanceFixture.expectRem(panel?.borderTopLeftRadius ?? "", 0.5, panelSize);
      expect(panel?.borderTopWidth).toBe("1px");
    });
});
