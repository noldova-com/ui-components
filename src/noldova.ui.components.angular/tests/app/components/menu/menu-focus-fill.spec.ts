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

import { ContextMenuTriggerDirective } from "../../../../src/app/components/menu/context-menu-trigger.directive";
import { MenuItemComponent } from "../../../../src/app/components/menu/menu-item.component";
import { MenuTriggerDirective } from "../../../../src/app/components/menu/menu-trigger.directive";
import { MenuComponent } from "../../../../src/app/components/menu/menu.component";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { provideOverlayLayer } from "../../../../src/app/services/provide-overlay-layer";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { FrameOverlayLayerFixture } from "../../../fixtures/frame-overlay-layer.fixture";

@Component({
  imports: [ContextMenuTriggerDirective, MenuComponent, MenuItemComponent, MenuTriggerDirective],
  template: `
    <span #menu="nolContextMenuTriggerFor" [nolContextMenuTriggerFor]="edit"></span>
    <input class="field" style="position: fixed; top: 20px; left: 20px; width: 160px; height: 24px;" (contextmenu)="menu.openAtPointer($event)"
      (keydown)="menu.openFromKeyboard($event)">
    <textarea class="area" style="position: fixed; top: 60px; left: 20px; width: 160px; height: 60px;" (contextmenu)="menu.openAtPointer($event)"
      (keydown)="menu.openFromKeyboard($event)"></textarea>
    <div class="terminal" style="position: fixed; top: 140px; left: 20px; width: 160px; height: 60px;" (mousedown)="$event.preventDefault(); keys.focus()"
      (contextmenu)="menu.openAtPointer($event)">
      <textarea #keys class="keys" style="position: absolute; left: -9999px; width: 10px; height: 10px;" (keydown)="menu.openFromKeyboard($event)"></textarea>
    </div>
    <button type="button" class="opener" style="position: fixed; top: 220px; left: 20px;" [nolMenuTriggerFor]="edit">Edit</button>
    <ng-template #edit>
      <nol-menu class="edit">
        <button nol-menu-item class="cut" icon="close" label="Cut" [disabled]="isCutDisabled()"></button>
        <button nol-menu-item class="copy" label="Copy"></button>
        <button nol-menu-item class="paste" label="Paste" [checked]="isPasteChecked() ? true : null"></button>
        <button nol-menu-item class="more" label="More" [nolMenuTriggerFor]="submenu"></button>
      </nol-menu>
    </ng-template>
    <ng-template #submenu>
      <nol-menu class="submenu">
        <button nol-menu-item class="nested" label="Nested"></button>
        <button nol-menu-item class="last" label="Last"></button>
      </nol-menu>
    </ng-template>
  `
})
class EditMenuHostComponent {
  public readonly isCutDisabled = signal(false);
  public readonly isPasteChecked = signal(false);
}

describe("The fill of a menu's focused row", () => {
  const none = "rgba(0, 0, 0, 0)";
  let fixture: ComponentFixture<EditMenuHostComponent>;
  let layer: FrameOverlayLayerFixture;

  beforeEach(async () => {
    AppearanceFixture.apply();
    layer = new FrameOverlayLayerFixture();
    TestBed.configureTestingModule({ providers: [provideOverlayLayer(() => layer)] });
    fixture = TestBed.createComponent(EditMenuHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    await layer.readyAsync();
  });

  afterEach(() => {
    fixture.destroy();
    AppearanceFixture.reset();
  });

  function part(name: string): HTMLElement {
    return DomFixture.one(DomFixture.host(fixture), `.${name}`);
  }

  function maybeRow(name: string): HTMLElement | null {
    return document.querySelector<HTMLElement>(`.cdk-overlay-container .${name}`) ?? layer.document.querySelector<HTMLElement>(`.${name}`);
  }

  function row(name: string): HTMLElement {
    return DomFixture.present(maybeRow(name));
  }

  function fill(name: string): string {
    const element = row(name);
    return DomFixture.present(element.ownerDocument.defaultView).getComputedStyle(element, "::before").backgroundColor;
  }

  function lit(): string {
    return AppearanceFixture.readColor(DefaultTheme.theme, ThemeMode.Light, "hover");
  }

  function litRows(): readonly string[] {
    return ["cut", "copy", "paste", "more"].filter(t => fill(t) !== none);
  }

  async function settledAsync(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise(resolve => requestAnimationFrame(resolve));
  }

  async function focusedAsync(name: string): Promise<void> {
    await settledAsync();
    await DomChangeFixture.untilAsync(() => expect(maybeRow(name)?.ownerDocument.activeElement === maybeRow(name) && maybeRow(name) !== null).toBe(true));
    await settledAsync();
  }

  async function typeAsync(name: string): Promise<void> {
    await userEvent.click(part(name));
    await userEvent.keyboard("a");
  }

  async function pressAsync(name: string): Promise<void> {
    await userEvent.click(part(name), { button: "right", position: { x: 80, y: 12 } });
  }

  for (const name of ["field", "area", "terminal"]) {
    it(`stays away when a press of the mouse on the ${name} opens the menu, until an arrow key goes on from the focused row`, async () => {
      await typeAsync(name);
      await pressAsync(name);
      await focusedAsync("cut");

      expect(row("cut").matches(":focus-visible")).toBe(true);
      expect(litRows()).toEqual([]);

      await userEvent.keyboard("{ArrowDown}");
      await focusedAsync("copy");
      expect([litRows(), fill("copy")]).toEqual([["copy"], lit()]);
    });

    it(`shows at once when a key on the ${name} opens the menu`, async () => {
      await typeAsync(name);
      await userEvent.keyboard("{Shift>}{F10}{/Shift}");
      await focusedAsync("cut");

      expect([litRows(), fill("cut")]).toEqual([["cut"], lit()]);
    });
  }

  it("stays away on a disabled first row, also under the pointer, and shows there with the keys", async () => {
    fixture.componentInstance.isCutDisabled.set(true);
    await typeAsync("field");
    await pressAsync("field");
    await focusedAsync("cut");
    const opened = litRows();
    await userEvent.hover(row("cut"));
    await settledAsync();
    const hovered = litRows();
    await userEvent.keyboard("{ArrowDown}{ArrowUp}");
    await focusedAsync("cut");

    expect([opened, hovered, litRows()]).toEqual([[], [], ["cut"]]);
  });

  it("stays away on a checked row that takes the focus, and the first arrow key goes on from it", async () => {
    fixture.componentInstance.isPasteChecked.set(true);
    await typeAsync("field");
    await pressAsync("field");
    await focusedAsync("paste");
    const opened = litRows();
    await userEvent.keyboard("{ArrowUp}");
    await focusedAsync("copy");

    expect([opened, litRows()]).toEqual([[], ["copy"]]);
  });

  for (const [key, next] of [["{End}", "more"], ["{Home}", "cut"], ["p", "paste"]] as const)
    it(`shows once ${key} is pressed`, async () => {
      await typeAsync("field");
      await pressAsync("field");
      await focusedAsync("cut");
      await userEvent.keyboard(key);
      await DomChangeFixture.untilAsync(() => expect(document.activeElement).toBe(row(next)));
      await settledAsync();

      expect(litRows()).toEqual([next]);
    });

  it("leaves the focused row's icon in its resting color until a key is pressed", async () => {
    const color = (): string => getComputedStyle(DomFixture.one(row("cut"), ".nol-menu-item-icon")).color;
    await typeAsync("field");
    await pressAsync("field");
    await focusedAsync("cut");
    const opened = color();
    await userEvent.keyboard("{ArrowDown}");
    await focusedAsync("copy");
    const resting = color();
    await userEvent.keyboard("{ArrowUp}");
    await focusedAsync("cut");

    expect(opened).toBe(resting);
    expect(color()).not.toBe(resting);
  });

  it("stays away while only a modifier key is pressed", async () => {
    await typeAsync("field");
    await pressAsync("field");
    await focusedAsync("cut");
    await userEvent.keyboard("{Shift}");
    await settledAsync();

    expect(litRows()).toEqual([]);
  });

  it("leaves the pointer's own fill to the row under it, and none once the pointer is off the rows", async () => {
    await typeAsync("field");
    await pressAsync("field");
    await focusedAsync("cut");
    await userEvent.hover(row("copy"));
    await DomChangeFixture.untilAsync(() => expect(litRows()).toEqual(["copy"]));
    await userEvent.hover(part("terminal"), { position: { x: 4, y: 50 } });

    await DomChangeFixture.untilAsync(() => expect(litRows()).toEqual([]));
    expect(document.activeElement).toBe(row("cut"));
  });

  it("stays away in a submenu the mouse opens, and shows on the row it goes back to with a key", async () => {
    await typeAsync("field");
    await pressAsync("field");
    await focusedAsync("cut");
    await userEvent.click(row("more"));
    await focusedAsync("nested");
    const nested = [row("nested").matches(":focus-visible"), fill("nested")];
    await userEvent.hover(part("terminal"), { position: { x: 4, y: 50 } });
    await userEvent.keyboard("{ArrowLeft}");
    await DomChangeFixture.untilAsync(() => expect(maybeRow("submenu")).toBeNull());
    await focusedAsync("more");

    expect(nested).toEqual([true, none]);
    expect(litRows()).toEqual(["more"]);
  });

  it("shows at once in a submenu a key opens", async () => {
    await typeAsync("field");
    await pressAsync("field");
    await focusedAsync("cut");
    await userEvent.keyboard("{End}{ArrowRight}");
    await focusedAsync("nested");

    expect(fill("nested")).toBe(lit());
  });

  it("shows at once when Enter on a button opens the menu, which reaches the button as a click", async () => {
    await typeAsync("field");
    part("opener").focus();
    await userEvent.keyboard("{Enter}");
    await focusedAsync("cut");

    expect(litRows()).toEqual(["cut"]);
  });

  it("stays away when a Control press opens the menu, as a Mac has it", async () => {
    await typeAsync("field");
    await userEvent.click(part("field"));
    part("field").dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 0, ctrlKey: true, clientX: 100, clientY: 32 }));
    await focusedAsync("cut");

    expect(row("cut").matches(":focus-visible")).toBe(true);
    expect(litRows()).toEqual([]);
  });

  it("outlines the focused row under forced colors only once a key is pressed", async () => {
    await ForcedColorsFixture.activateAsync();
    try {
      const outline = (name: string): string => getComputedStyle(row(name), "::before").outlineStyle;
      await typeAsync("field");
      await pressAsync("field");
      await focusedAsync("cut");
      const opened = outline("cut");
      await userEvent.keyboard("{ArrowDown}");
      await focusedAsync("copy");

      expect([opened, outline("cut"), outline("copy")]).toEqual(["none", "none", "solid"]);
    }
    finally {
      await ForcedColorsFixture.resetAsync();
    }
  });

  it("stays away in the app's layer until a key is pressed there", async () => {
    layer.cover();
    await typeAsync("field");
    await pressAsync("field");
    await focusedAsync("cut");
    const opened = [row("cut").ownerDocument === layer.document, litRows()];
    await userEvent.keyboard("{ArrowDown}");
    await focusedAsync("copy");

    expect(opened).toEqual([true, []]);
    expect(row("copy").classList.contains("nol-menu-item-quiet")).toBe(false);
  });
});
