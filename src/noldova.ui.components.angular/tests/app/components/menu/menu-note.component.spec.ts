/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { MenuGroupComponent } from "../../../../src/app/components/menu/menu-group.component";
import { MenuItemComponent } from "../../../../src/app/components/menu/menu-item.component";
import { MenuNoteComponent } from "../../../../src/app/components/menu/menu-note.component";
import { MenuTriggerDirective } from "../../../../src/app/components/menu/menu-trigger.directive";
import { MenuComponent } from "../../../../src/app/components/menu/menu.component";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";

@Component({
  imports: [MenuComponent, MenuGroupComponent, MenuItemComponent, MenuNoteComponent],
  template: `
    <div style="display: flex; align-items: start; gap: 1rem;">
      <nol-menu class="plain">
        <button nol-menu-item class="first" label="Copy a link"></button>
        <button nol-menu-item class="last" label="Send a copy"></button>
      </nol-menu>
      <nol-menu class="noted" aria-describedby="outside">
        <button nol-menu-item class="first" label="Copy a link"></button>
        <nol-menu-note class="between">{{ text }}</nol-menu-note>
        <nol-menu-group label="Copies">
          <button nol-menu-item class="last" label="Send a copy"></button>
          <nol-menu-note class="grouped">{{ text }}</nol-menu-note>
        </nol-menu-group>
      </nol-menu>
      <nol-menu class="iconic">
        <button nol-menu-item class="first" label="Copy a link" icon="link"></button>
        <nol-menu-note class="between">{{ text }}</nol-menu-note>
      </nol-menu>
      <nol-menu class="alone"><nol-menu-note class="between">Nothing yet.</nol-menu-note></nol-menu>
    </div>
  `
})
class NoteHostComponent {
  public readonly text: string = "A link shows later changes, and a copy stays as it was when it was sent.";
}

@Component({
  imports: [MenuComponent, MenuItemComponent, MenuNoteComponent, MenuTriggerDirective],
  template: `
    <button type="button" class="trigger" [nolMenuTriggerFor]="recent">Recent files</button>
    <ng-template #recent>
      <nol-menu class="recent" aria-label="Recent files">
        @for (file of files(); track file) {
          <button nol-menu-item [label]="file"></button>
        }
        <nol-menu-note>Only files of this week stand here.</nol-menu-note>
      </nol-menu>
    </ng-template>
  `
})
class NotePopupHostComponent {
  public readonly files: WritableSignal<readonly string[]> = signal([]);
}

describe("MenuNoteComponent", () => {
  const host = (fixture: ComponentFixture<unknown>, name: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), `nol-menu.${name}`);
  const textStart = (note: HTMLElement): number => DomFixture.one(note, ".nol-menu-note-text").getBoundingClientRect().left;

  afterEach(async () => {
    await ForcedColorsFixture.resetAsync();
    AppearanceFixture.reset();
  });

  describe("in a menu", () => {
    let fixture: ComponentFixture<NoteHostComponent>;

    beforeEach(async () => {
      AppearanceFixture.apply();
      fixture = TestBed.createComponent(NoteHostComponent);
      fixture.detectChanges();
      await fixture.whenStable();
    });

    for (const mode of AppearanceFixture.modes)
      for (const theme of AppearanceFixture.themes)
        it(`starts where the labels start, wraps in the rows' width and is muted, in the ${theme.id} theme in ${mode} mode`, async () => {
          AppearanceFixture.apply(theme, mode);
          await fixture.whenStable();
          for (const name of ["noted", "iconic"])
            for (const note of host(fixture, name).querySelectorAll<HTMLElement>("nol-menu-note")) {
              const box = note.getBoundingClientRect();
              const menu = host(fixture, name).getBoundingClientRect();

              const label = DomFixture.one(host(fixture, name), ".first .nol-menu-item-label").getBoundingClientRect();
              AppearanceFixture.expectPixels(textStart(note), label.left);
              expect(box.height).toBeGreaterThan(parseFloat(getComputedStyle(note).lineHeight) * 2);
              expect(note.scrollWidth).toBeLessThanOrEqual(note.clientWidth);
              expect(box.right).toBeLessThanOrEqual(menu.right);
              expect(getComputedStyle(note).color).toBe(AppearanceFixture.readColor(theme, mode, "text-muted"));
              AppearanceFixture.expectPixels(parseFloat(getComputedStyle(note).fontSize), AppearanceFixture.measureLook("text-label"));
            }
          AppearanceFixture.expectPixels(host(fixture, "noted").getBoundingClientRect().width, host(fixture, "plain").getBoundingClientRect().width);
        });

    it("stands clear of the rows around it", () => {
      const noted = host(fixture, "noted");
      const note = DomFixture.one(noted, ".between").getBoundingClientRect();

      AppearanceFixture.expectPixels(note.top, DomFixture.one(noted, ".first").getBoundingClientRect().bottom);
      AppearanceFixture.expectPixels(DomFixture.one(noted, "nol-menu-group").getBoundingClientRect().top, note.bottom);
    });

    it("gives a menu that holds nothing else 14rem for its text", () => {
      const text = DomFixture.one(host(fixture, "alone"), ".nol-menu-note-text");
      AppearanceFixture.expectPixels(text.getBoundingClientRect().width, AppearanceFixture.toPixels(14));
    });

    it("describes its menu beside the description the app gave it, and is no menu item", () => {
      const noted = host(fixture, "noted");
      const ids = [...noted.querySelectorAll("nol-menu-note")].map(t => t.id);

      expect(new Set(ids).size).toBe(2);
      expect(noted.getAttribute("aria-describedby")).toBe(["outside", ...ids].join(" "));
      expect(host(fixture, "plain").hasAttribute("aria-describedby")).toBe(false);
      expect([...noted.querySelectorAll("nol-menu-note")].map(t => [t.getAttribute("aria-hidden"), t.getAttribute("role"), t.hasAttribute("tabindex")]))
        .toEqual([["true", null, false], ["true", null, false]]);
    });

    it("keeps the system's text color under forced colors", async () => {
      await ForcedColorsFixture.activateAsync();
      await fixture.whenStable();

      expect(getComputedStyle(DomFixture.one(host(fixture, "noted"), ".between")).color).toBe(ForcedColorsFixture.resolve("CanvasText"));
    });
  });

  describe("in a menu that opens", () => {
    let fixture: ComponentFixture<NotePopupHostComponent>;

    const trigger = (): HTMLElement => DomFixture.one(document, ".trigger");
    const menu = (): HTMLElement => DomFixture.one(document, ".cdk-overlay-container nol-menu.recent");
    const activeText = (): string | undefined => document.activeElement?.querySelector(".nol-menu-item-label")?.textContent;

    beforeEach(async () => {
      AppearanceFixture.apply();
      fixture = TestBed.createComponent(NotePopupHostComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      trigger().focus();
    });

    afterEach(() => fixture.destroy());

    for (const key of ["{Enter}", "{ArrowDown}", "{ArrowUp}"])
      it(`takes the focus to the menu with ${key} while there are no rows, and Escape closes it`, async () => {
        await userEvent.keyboard(key);
        await DomChangeFixture.untilAsync(() => expect(document.activeElement).toBe(menu()));
        expect(menu().getAttribute("aria-describedby")).toBe(DomFixture.one(menu(), "nol-menu-note").id);

        await userEvent.keyboard("{Escape}");
        await DomChangeFixture.untilAsync(() => expect(document.querySelector("nol-menu.recent")).toBeNull());
        expect(document.activeElement).toBe(trigger());
      });

    it("moves to the rows that come while it is open", async () => {
      await userEvent.keyboard("{Enter}");
      await DomChangeFixture.untilAsync(() => expect(document.activeElement).toBe(menu()));
      fixture.componentInstance.files.set(["harbour.md", "tides.md"]);
      await fixture.whenStable();
      await userEvent.keyboard("{ArrowDown}");

      await DomChangeFixture.untilAsync(() => expect(activeText()).toBe("harbour.md"));
    });

    it("is passed over by the arrow keys, Home, End and type-ahead, and a click on it does nothing", async () => {
      fixture.componentInstance.files.set(["harbour.md", "tides.md"]);
      await fixture.whenStable();
      await userEvent.keyboard("{Enter}");
      await DomChangeFixture.untilAsync(() => expect(activeText()).toBe("harbour.md"));
      const visited: (string | undefined)[] = [];
      for (const key of ["{ArrowDown}", "{ArrowDown}", "{End}", "{Home}", "{ArrowUp}", "o"]) {
        await userEvent.keyboard(key);
        visited.push(activeText());
      }
      expect(visited).toEqual(["tides.md", "harbour.md", "tides.md", "harbour.md", "tides.md", "tides.md"]);

      await userEvent.click(DomFixture.one(menu(), "nol-menu-note"));
      expect(menu().isConnected).toBe(true);
    });
  });
});
