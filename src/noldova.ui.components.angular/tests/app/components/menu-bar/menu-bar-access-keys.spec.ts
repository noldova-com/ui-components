/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, EnvironmentInjector, createComponent, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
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
      @if (isFileShown()) {
        <button type="button" nol-menu-bar-item class="file" label="File" [accessLetter]="fileKey()" [aria-keyshortcuts]="fileShortcut()"></button>
      }
      <button type="button" nol-menu-bar-item class="format" label="Format" [accessLetter]="hasOthers() ? 'O' : null"></button>
      <button type="button" nol-menu-bar-item class="help" label="Help" [accessLetter]="hasOthers() ? 'z' : null" [attr.aria-keyshortcuts]="helpShortcut()"></button>
      <button type="button" nol-menu-bar-item class="view" label="View" aria-keyshortcuts="F10" [accessLetter]="viewKey()"></button>
    </nol-menu-bar>
    <button type="button" class="elsewhere">Elsewhere</button>
  `
})
class LettersHostComponent {
  public readonly fileKey = signal<string | null>("f");
  public readonly viewKey = signal<string | null>(null);
  public readonly fileShortcut = signal<string | null>(null);
  public readonly helpShortcut = signal<string | null>(null);
  public readonly isFileShown = signal(true);
  public readonly hasOthers = signal(true);
}

describe("MenuBarComponent's access letters", () => {
  let fixture: ComponentFixture<LettersHostComponent>;

  afterEach(async () => {
    await userEvent.keyboard("{/x}{/Alt}{/Shift}{/Control}");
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

  async function setAsync(change: (host: LettersHostComponent) => void): Promise<void> {
    change(fixture.componentInstance);
    await fixture.whenStable();
  }

  function shortcutOf(name: string): string | null {
    return item(name).getAttribute("aria-keyshortcuts");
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

  it("keeps the underlines when an app moves the focus to the bar on Alt alone after a press of the mouse", async () => {
    await renderAsync(false);
    await userEvent.click(item("elsewhere"));
    await userEvent.keyboard("{Alt>}{/Alt}");
    item("file").focus();

    await DomChangeFixture.untilAsync(() => expect(underlined()).toEqual(["F", "o"]));
  });

  it("shows no underlines while an item has the focus from a press of the mouse, also after a key", async () => {
    await renderAsync(false);
    await userEvent.keyboard("{Alt>}{/Alt}");
    await userEvent.click(item("file"));
    await fixture.whenStable();

    expect([document.activeElement, underlined()]).toEqual([item("file"), []]);
  });

  it("follows the last input on the item that has the focus, from the keyboard to the mouse and back", async () => {
    await renderAsync(false);
    await userEvent.keyboard("{Alt>}{/Alt}");
    item("file").focus();
    await DomChangeFixture.untilAsync(() => expect(underlined()).toEqual(["F", "o"]));
    await userEvent.click(item("file"));
    await DomChangeFixture.untilAsync(() => expect(underlined()).toEqual([]));

    await userEvent.keyboard("{Alt>}{/Alt}");
    item("file").focus();
    await fixture.whenStable();
    expect([document.activeElement, underlined()]).toEqual([item("file"), ["F", "o"]]);
  });

  for (const isMouse of [false, true])
    it(`shows the bar's only letter ${isMouse ? "no more once the mouse pressed the bar" : "again"} when it comes back after Alt alone moved the focus to the bar`, async () => {
      await renderAsync(false);
      await setAsync(t => t.hasOthers.set(false));
      await userEvent.click(item("elsewhere"));
      await userEvent.keyboard("{Alt>}{/Alt}");
      item("file").focus();
      await DomChangeFixture.untilAsync(() => expect(underlined()).toEqual(["F"]));
      await setAsync(t => t.fileKey.set(null));
      if (isMouse)
        await userEvent.click(item("file"));
      await setAsync(t => t.fileKey.set("f"));

      expect([document.activeElement, underlined()]).toEqual([item("file"), isMouse ? [] : ["F"]]);
    });

  it("reads each label as one name to a screen reader, with the letter's key beside it", async () => {
    await renderAsync(false);
    await pressAsync("{Alt>}", ["F", "o"]);

    expect(await AccessibilityFixture.namesAsync("menuitem")).toEqual(["File", "Format", "Help", "View"]);
    expect(shortcuts()).toEqual(["Alt+F", "Alt+O", "Alt+Z", "F10"]);
  });

  it("shows none and names no key on macOS, also with the keyboard on the bar", async () => {
    await renderAsync(true);
    await userEvent.keyboard("{Alt>}");
    item("file").focus();
    await fixture.whenStable();

    expect([underlined(), shortcuts()]).toEqual([[], [null, null, null, "F10"]]);
  });

  it("keeps the underlines away when Shift is let go before the key pressed with it", async () => {
    await renderAsync(false);
    await pressAsync("{Alt>}", ["F", "o"]);
    await userEvent.keyboard("{Shift>}{x>}{/Shift}");
    await fixture.whenStable();

    expect(underlined()).toEqual([]);
    await pressAsync("{/x}{/Alt}{Alt>}", ["F", "o"]);
  });

  it("follows the bar's only letter while the keyboard stays on the bar", async () => {
    await renderAsync(false);
    await setAsync(t => {
      t.hasOthers.set(false);
      t.fileKey.set(null);
    });
    item("view").focus();
    await userEvent.keyboard("{ArrowLeft}");
    const seen: string[][] = [];
    for (const change of [(t: LettersHostComponent) => t.fileKey.set("f"), (t: LettersHostComponent) => t.fileKey.set(null), (t: LettersHostComponent) => t.fileKey.set("f"),
      (t: LettersHostComponent) => t.isFileShown.set(false), (t: LettersHostComponent) => t.isFileShown.set(true)]) {
      await setAsync(change);
      seen.push(underlined());
    }

    expect(seen).toEqual([["F"], [], ["F"], [], ["F"]]);
    expect(document.activeElement).toBe(item("help"));
  });

  for (const isApple of [false, true])
    it(`keeps the shortcuts an app gives an item, ${isApple ? "alone on macOS" : "before its letter's key"}`, async () => {
      await renderAsync(isApple);
      const added = (own: string, key: string): string => isApple ? own : `${own} ${key}`;
      await setAsync(t => {
        t.viewKey.set("v");
        t.fileShortcut.set("F9");
      });
      const named = [shortcutOf("view"), shortcutOf("file")];
      await setAsync(t => t.fileShortcut.set("F8"));
      const changed = shortcutOf("file");
      await setAsync(t => {
        t.viewKey.set(null);
        t.fileKey.set(null);
      });
      const cleared = [shortcutOf("view"), shortcutOf("file")];
      await setAsync(t => t.fileShortcut.set(null));

      expect([named, changed]).toEqual([[added("F10", "Alt+V"), added("F9", "Alt+F")], added("F8", "Alt+F")]);
      expect([cleared, shortcutOf("file")]).toEqual([["F10", "F8"], null]);
    });

  for (const isApple of [false, true])
    it(`tells the app's own key from the same key of a letter ${isApple ? "on macOS" : "on Windows and Linux"}`, async () => {
      await renderAsync(isApple);
      await setAsync(t => t.fileShortcut.set("Alt+F F9"));
      const both = shortcutOf("file");
      await setAsync(t => t.fileShortcut.set(null));
      await setAsync(t => {
        t.fileShortcut.set("Alt+F");
        t.fileKey.set(null);
      });

      expect([both, shortcutOf("file")]).toEqual(["Alt+F F9", "Alt+F"]);
    });

  it("leaves alone the attribute an app binds itself on an item with no letter", async () => {
    await renderAsync(false);
    fixture.destroy();
    fixture = TestBed.createComponent(LettersHostComponent);
    await setAsync(t => {
      t.hasOthers.set(false);
      t.helpShortcut.set("F1");
    });

    expect(shortcutOf("help")).toBe("F1");
  });

  for (const isApple of [false, true])
    it(`names the letter's key ${isApple ? "no more on macOS" : "once"} on a prerendered item that has it already`, async () => {
      await renderAsync(isApple);
      const host = document.createElement("button");
      host.setAttribute("aria-keyshortcuts", "Alt+F");
      const shown = createComponent(MenuBarItemComponent, {
        environmentInjector: TestBed.inject(EnvironmentInjector), elementInjector: fixture.debugElement.query(By.directive(MenuBarComponent)).injector, hostElement: host
      });
      shown.setInput("label", "File");
      shown.setInput("accessLetter", "f");
      shown.changeDetectorRef.detectChanges();
      const named = host.getAttribute("aria-keyshortcuts");
      shown.destroy();

      expect(named).toBe(isApple ? null : "Alt+F");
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
