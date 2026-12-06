/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { GalleryToolCallComponent } from "../../../../src/app/components/gallery/gallery-tool-call.component";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { CodeHighlighterTokens } from "../../../../src/app/models/code-highlighter-tokens";
import type { Theme } from "../../../../src/app/models/theme";
import { provideCodeHighlighting } from "../../../../src/app/services/provide-code-highlighting";
import { CodeHighlightingFixture } from "../../../../src/testing/models/code-highlighting-fixture";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";

class NumberedOutputCell {
  public readonly fixture: ComponentFixture<GalleryToolCallComponent>;
  public readonly output: HTMLElement;

  private constructor(fixture: ComponentFixture<GalleryToolCallComponent>, output: HTMLElement) {
    this.fixture = fixture;
    this.output = output;
  }

  public static async showAsync(theme: Theme): Promise<NumberedOutputCell> {
    TestBed.configureTestingModule({ providers: [provideCodeHighlighting(), CodeHighlightingFixture.sharedShiki, { provide: CodeHighlighterTokens.tokenizeTimeLimit, useValue: 0 }] });
    AppearanceFixture.apply(theme, ThemeMode.Light);
    const fixture = TestBed.createComponent(GalleryToolCallComponent);
    fixture.detectChanges();
    const output = DomFixture.one(DomFixture.host(fixture), "nol-gallery-cell[aria-label=\"Numbered output\"] .nol-tool-call-output");
    await DomChangeFixture.untilAsync(() => {
      fixture.detectChanges();
      expect(output.querySelector(".nol-code-string")).not.toBeNull();
    });
    return new NumberedOutputCell(fixture, output);
  }
}

describe("GalleryToolCallComponent", () => {
  let cell: NumberedOutputCell | null = null;

  afterEach(async () => {
    await ForcedColorsFixture.resetAsync();
    cell?.fixture.destroy();
    cell = null;
    AppearanceFixture.reset();
  });

  for (const theme of AppearanceFixture.themes)
    it(`shows a numbered output cell, its numbers in the output's own color and its code in the ${theme.id} theme's code colors in each mode, and in one color under forced colors`, async () => {
      cell = await NumberedOutputCell.showAsync(theme);
      const output = cell.output;
      const lines = Array.from(output.querySelectorAll<HTMLElement>(".nol-code-line"));
      const string = DomFixture.one(output, ".nol-code-string");

      expect(lines.map(t => t.firstChild?.nodeType)).toEqual(Array(4).fill(Node.TEXT_NODE));
      expect(lines.map(t => t.firstChild?.textContent?.slice(0, 7))).toEqual(["     1→", "     2→", "     3→", "     4→"]);
      for (const mode of AppearanceFixture.modes) {
        AppearanceFixture.apply(theme, mode);

        expect(lines.map(t => getComputedStyle(t).color)).toEqual(Array(4).fill(getComputedStyle(output).color));
        expect(getComputedStyle(string).color).toBe(AppearanceFixture.readColor(theme, mode, "code-string"));
      }

      await ForcedColorsFixture.activateAsync();

      expect(getComputedStyle(string).color).toBe(getComputedStyle(output).color);
    });
});
