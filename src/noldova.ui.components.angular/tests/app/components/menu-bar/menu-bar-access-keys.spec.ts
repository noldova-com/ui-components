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

import { MenuBarItemComponent } from "../../../../src/app/components/menu-bar/menu-bar-item.component";
import { MenuBarComponent } from "../../../../src/app/components/menu-bar/menu-bar.component";
import { BrowserSystem } from "../../../../src/app/services/browser-system";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { AccessibilityFixture } from "../../../fixtures/accessibility.fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";

@Component({
  imports: [MenuBarComponent, MenuBarItemComponent],
  template: `
    <nol-menu-bar label="Menus">
      <button type="button" nol-menu-bar-item class="file" label="File" [accessLetter]="fileKey()"></button>
      <button type="button" nol-menu-bar-item class="format" label="Format" accessLetter="O"></button>
      <button type="button" nol-menu-bar-item class="help" label="Help" accessLetter="z"></button>
      <button type="button" nol-menu-bar-item class="view" label="View"></button>
    </nol-menu-bar>
    <button type="button" class="elsewhere">Elsewhere</button>
  `
})
class LettersHostComponent {
  public readonly fileKey = signal<string | null>("f");
}

describe("MenuBarComponent's access letters", () => {
  let fixture: ComponentFixture<LettersHostComponent>;

  afterEach(async () => {
    await userEvent.keyboard("{/Alt}{/Shift}{/Control}");
    fixture.destroy();
    AppearanceFixture.reset();
  });

  async function renderAsync(isApple: boolean): Promise<void> {
    AppearanceFixture.apply();
    TestBed.configureTestingModule({ providers: [{ provide: BrowserSystem, useValue: { isApple } }] });
    fixture = TestBed.createComponent(LettersHostComponent);
    await fixture.whenStable();
  }

  function underlined(): string[] {
    return [...DomFixture.host(fixture).querySelectorAll("nol-menu-bar button *")].filter(t => getComputedStyle(t).textDecorationLine === "underline").map(t => t.textContent);
  }

  function item(name: string): HTMLElement {
    return DomFixture.one(DomFixture.host(fixture), `.${name}`);
  }

  function shortcuts(): (string | null)[] {
    return [...DomFixture.host(fixture).querySelectorAll("nol-menu-bar button")].map(t => t.getAttribute("aria-keyshortcuts"));
  }

  function letter(): HTMLElement {
    return DomFixture.one(DomFixture.host(fixture), ".file .nol-menu-bar-item-access-key");
  }

  function boxes(): string[] {
    return [...DomFixture.host(fixture).querySelectorAll("nol-menu-bar button, nol-menu-bar button *")].map(t => JSON.stringify(t.getBoundingClientRect()));
  }

  async function pressAsync(keys: string, expected: readonly string[]): Promise<void> {
    await userEvent.keyboard(keys);
    await DomChangeFixture.untilAsync(() => expect(underlined()).toEqual(expected));
  }

  it("underlines each item's letter while Alt is held, whatever its case, and moves nothing", async () => {
    await renderAsync(false);
    const resting = boxes();
    const before = underlined();
    await pressAsync("{Alt>}", ["F", "o"]);
    const held = boxes();
    await pressAsync("{/Alt}", []);

    expect([before, held]).toEqual([[], resting]);
  });

  for (const key of ["Shift", "Control"])
    it(`takes the underlines away while ${key} is held with Alt, and brings them back without it`, async () => {
      await renderAsync(false);
      await pressAsync("{Alt>}", ["F", "o"]);

      await pressAsync(`{${key}>}`, []);
      await pressAsync(`{/${key}}`, ["F", "o"]);
    });

  it("takes the underlines away once another key is pressed with Alt, and keeps them away until Alt is pressed again", async () => {
    await renderAsync(false);
    await pressAsync("{Alt>}", ["F", "o"]);

    await pressAsync("{x>}", []);
    await pressAsync("{/x}", []);
    await pressAsync("{/Alt}{Alt>}", ["F", "o"]);
  });

  it("takes the underlines away when the window loses the focus, as with Alt+Tab", async () => {
    await renderAsync(false);
    await pressAsync("{Alt>}", ["F", "o"]);
    window.dispatchEvent(new FocusEvent("blur"));

    await DomChangeFixture.untilAsync(() => expect(underlined()).toEqual([]));
  });

  it("keeps the underlines while the keyboard is on the bar, as after Alt alone, until the focus leaves it", async () => {
    await renderAsync(false);
    await pressAsync("{Alt>}", ["F", "o"]);
    await userEvent.keyboard("{/Alt}");
    item("file").focus();
    await DomChangeFixture.untilAsync(() => expect(underlined()).toEqual(["F", "o"]));

    await pressAsync("{ArrowRight}", ["F", "o"]);
    expect(document.activeElement).toBe(item("format"));
    item("elsewhere").focus();
    await DomChangeFixture.untilAsync(() => expect(underlined()).toEqual([]));
  });

  it("shows no underlines while an item has the focus from a press of the mouse", async () => {
    await renderAsync(false);
    await userEvent.click(item("file"));
    await fixture.whenStable();

    expect([document.activeElement, underlined()]).toEqual([item("file"), []]);
  });

  it("reads each label as one name to a screen reader, with the letter's key beside it", async () => {
    await renderAsync(false);
    await pressAsync("{Alt>}", ["F", "o"]);

    expect(await AccessibilityFixture.namesAsync("menuitem")).toEqual(["File", "Format", "Help", "View"]);
    expect(shortcuts()).toEqual(["Alt+F", "Alt+O", "Alt+Z", null]);
  });

  it("shows none and names no key on macOS, also with the keyboard on the bar", async () => {
    await renderAsync(true);
    await userEvent.keyboard("{Alt>}");
    item("file").focus();
    await fixture.whenStable();

    expect([underlined(), shortcuts()]).toEqual([[], [null, null, null, null]]);
  });

  it("follows a changed letter, and shows none once an item names none", async () => {
    await renderAsync(false);
    await pressAsync("{Alt>}", ["F", "o"]);
    fixture.componentInstance.fileKey.set("l");
    await fixture.whenStable();
    const changed = underlined();
    fixture.componentInstance.fileKey.set(null);
    await fixture.whenStable();

    expect([changed, underlined()]).toEqual([["l", "o"], ["o"]]);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`draws the underline as thick as a border in the label's color, in the ${theme.id} theme in ${mode} mode`, async () => {
        await renderAsync(false);
        AppearanceFixture.apply(theme, mode);
        await pressAsync("{Alt>}", ["F", "o"]);
        const style = getComputedStyle(letter());

        expect([style.textDecorationThickness, style.textDecorationColor])
          .toEqual([`${AppearanceFixture.measureLook("border-width")}px`, getComputedStyle(DomFixture.one(DomFixture.host(fixture), ".view")).color]);
      });

  it("draws the underlined letter in ButtonText under forced colors, as the rest of its label", async () => {
    await renderAsync(false);
    await ForcedColorsFixture.activateAsync();
    try {
      await pressAsync("{Alt>}", ["F", "o"]);

      expect([letter(), letter().parentElement ?? letter()].map(t => getComputedStyle(t).color)).toEqual([ForcedColorsFixture.resolve("ButtonText"), ForcedColorsFixture.resolve("ButtonText")]);
    }
    finally {
      await ForcedColorsFixture.resetAsync();
    }
  });
});
