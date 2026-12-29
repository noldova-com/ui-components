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

import { MenuBarItemComponent } from "../../../../src/app/components/menu-bar/menu-bar-item.component";
import { MenuBarComponent } from "../../../../src/app/components/menu-bar/menu-bar.component";
import { MenuGroupComponent } from "../../../../src/app/components/menu/menu-group.component";
import { MenuItemComponent } from "../../../../src/app/components/menu/menu-item.component";
import { MenuNoteComponent } from "../../../../src/app/components/menu/menu-note.component";
import { MenuSeparatorComponent } from "../../../../src/app/components/menu/menu-separator.component";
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

@Component({
  imports: [MenuComponent, MenuGroupComponent, MenuItemComponent, MenuNoteComponent, MenuSeparatorComponent],
  template: `
    <div style="display: flex; align-items: start; gap: 1rem;">
      <nol-menu class="grouped">
        <button nol-menu-item label="Open"></button>
        <button nol-menu-item label="New"></button>
        <nol-menu-group label="Old">
          @if (hasNotes()) {
            <nol-menu-note>{{ text }}</nol-menu-note>
          }
        </nol-menu-group>
      </nol-menu>
      <nol-menu class="two"><nol-menu-note>{{ text }}</nol-menu-note><nol-menu-note>{{ text }}</nol-menu-note></nol-menu>
      <nol-menu class="parted">
        @for (file of files(); track file) {
          <button nol-menu-item [label]="file"></button>
        }
        <nol-menu-separator />
        <nol-menu-note>{{ text }}</nol-menu-note>
      </nol-menu>
      <nol-menu class="labelled"><nol-menu-group label="Old"><nol-menu-note>{{ text }}</nol-menu-note></nol-menu-group></nol-menu>
    </div>
  `
})
class NoteWidthHostComponent {
  public readonly text: string = "No file was opened yet, and the ones of last week stand in the archive.";
  public readonly hasNotes: WritableSignal<boolean> = signal(true);
  public readonly files: WritableSignal<readonly string[]> = signal([]);
}

@Component({
  imports: [MenuComponent, MenuItemComponent, MenuNoteComponent],
  template: `
    <nol-menu class="described" [attr.aria-describedby]="hint()">
      <button nol-menu-item label="Open"></button>
      @if (hasNote()) {
        <nol-menu-note>Only files of this week stand here.</nol-menu-note>
      }
    </nol-menu>
  `
})
class NoteDescriptionHostComponent {
  public readonly hint: WritableSignal<string | null> = signal("hint");
  public readonly hasNote: WritableSignal<boolean> = signal(false);
}

@Component({
  imports: [MenuBarComponent, MenuBarItemComponent, MenuComponent, MenuItemComponent, MenuNoteComponent, MenuTriggerDirective],
  template: `
    <div style="padding-inline: 20rem" [attr.dir]="direction()">
      <button type="button" class="trigger" [nolMenuTriggerFor]="file">File</button>
      <button type="button" class="empty" [nolMenuTriggerFor]="noted">Recent files</button>
      <nol-menu-bar label="Menus">
        <button nol-menu-bar-item class="bar-file" label="File" [nolMenuTriggerFor]="file"></button>
        <button nol-menu-bar-item class="bar-recent" label="Recent files" [nolMenuTriggerFor]="noted"></button>
        <button nol-menu-bar-item class="bar-edit" label="Edit" [nolMenuTriggerFor]="edit"></button>
      </nol-menu-bar>
    </div>
    <ng-template #file>
      <nol-menu class="file"><button nol-menu-item class="recent" label="Recent files" [nolMenuTriggerFor]="noted"></button></nol-menu>
    </ng-template>
    <ng-template #edit><nol-menu class="edit"><button nol-menu-item label="Copy"></button></nol-menu></ng-template>
    <ng-template #noted><nol-menu class="noted"><nol-menu-note>No file was opened yet.</nol-menu-note></nol-menu></ng-template>
  `
})
class NoteArrowHostComponent {
  public readonly direction: WritableSignal<"ltr" | "rtl"> = signal("ltr");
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

  describe("in a menu's width", () => {
    let fixture: ComponentFixture<NoteWidthHostComponent>;

    const width = (name: string): number => host(fixture, name).getBoundingClientRect().width;

    beforeEach(async () => {
      AppearanceFixture.apply();
      fixture = TestBed.createComponent(NoteWidthHostComponent);
      fixture.detectChanges();
      await fixture.whenStable();
    });

    it("leaves a menu as wide as its rows when it stands alone in a group", async () => {
      const noted = width("grouped");
      fixture.componentInstance.hasNotes.set(false);
      await fixture.whenStable();

      AppearanceFixture.expectPixels(noted, width("grouped"));
    });

    for (const name of ["two", "parted", "labelled"])
      it(`gives each note 14rem in the ${name} menu, which has no rows`, () => {
        for (const text of host(fixture, name).querySelectorAll(".nol-menu-note-text"))
          AppearanceFixture.expectPixels(text.getBoundingClientRect().width, AppearanceFixture.toPixels(14));
      });

    it("takes the rows' width once rows come", async () => {
      const empty = width("parted");
      fixture.componentInstance.files.set(["Tides"]);
      await fixture.whenStable();

      expect(width("parted")).toBeLessThan(empty);
    });
  });

  it("keeps a description the app binds, with and without a note", async () => {
    const fixture = TestBed.createComponent(NoteDescriptionHostComponent);
    const app = fixture.componentInstance;
    const seen: (string | null)[] = [];
    const readAsync = async (): Promise<void> => {
      await fixture.whenStable();
      const note = host(fixture, "described").querySelector("nol-menu-note");
      seen.push(host(fixture, "described").getAttribute("aria-describedby")?.replace(note?.id ?? "none", "note") ?? null);
    };
    await readAsync();
    app.hint.set("other");
    await readAsync();
    app.hasNote.set(true);
    await readAsync();
    app.hint.set("hint");
    await readAsync();
    app.hint.set(null);
    await readAsync();
    app.hint.set("other");
    await readAsync();
    app.hasNote.set(false);
    await readAsync();
    app.hint.set(null);
    await readAsync();

    expect(seen).toEqual(["hint", "other", "other note", "hint note", "note", "other note", "other", null]);
  });

  for (const direction of ["ltr", "rtl"] as const)
    describe(`left by the arrow keys, ${direction}`, () => {
      let fixture: ComponentFixture<NoteArrowHostComponent>;

      const forward = direction === "ltr" ? "{ArrowRight}" : "{ArrowLeft}";
      const back = direction === "ltr" ? "{ArrowLeft}" : "{ArrowRight}";
      const one = (name: string): HTMLElement => DomFixture.one(document, `.${name}`);
      const open = (): readonly string[] => [...document.querySelectorAll(".cdk-overlay-container nol-menu")]
        .flatMap(t => ["file", "edit", "noted"].filter(name => t.classList.contains(name)));
      const openAsync = async (trigger: string, key: string, menu: string): Promise<void> => {
        one(trigger).focus();
        await userEvent.keyboard(key);
        await DomChangeFixture.untilAsync(() => expect(document.activeElement).toBe(one(menu)));
      };

      beforeEach(async () => {
        AppearanceFixture.apply();
        fixture = TestBed.createComponent(NoteArrowHostComponent);
        fixture.componentInstance.direction.set(direction);
        fixture.detectChanges();
        await fixture.whenStable();
      });

      afterEach(() => fixture.destroy());

      for (const trigger of ["trigger", "bar-file"])
        it(`goes back from a submenu to its row, in the menu of ${trigger}`, async () => {
          await openAsync(trigger, "{Enter}", "recent");
          await openAsync("recent", forward, "noted");
          await userEvent.keyboard(back);

          await DomChangeFixture.untilAsync(() => expect(open()).toEqual(["file"]));
          expect(document.activeElement).toBe(one("recent"));
        });

      it("moves along a menu bar and opens the menu beside it", async () => {
        await openAsync("bar-recent", "{ArrowDown}", "noted");
        await userEvent.keyboard(forward);
        await DomChangeFixture.untilAsync(() => expect([document.activeElement, open()]).toEqual([one("bar-edit"), ["edit"]]));
        await userEvent.keyboard(back);
        await DomChangeFixture.untilAsync(() => expect([document.activeElement, open()]).toEqual([one("bar-recent"), ["noted"]]));

        await openAsync("bar-recent", "{ArrowDown}", "noted");
        await userEvent.keyboard(back);
        await DomChangeFixture.untilAsync(() => expect([document.activeElement, open()]).toEqual([one("bar-file"), ["file"]]));
      });

      it("stays in a menu that no menu or bar holds, and with Shift", async () => {
        await openAsync("empty", "{Enter}", "noted");
        await userEvent.keyboard(`${forward}${back}`);
        expect([document.activeElement, open()]).toEqual([one("noted"), ["noted"]]);
        await userEvent.keyboard("{Escape}");

        await openAsync("bar-recent", "{ArrowDown}", "noted");
        await userEvent.keyboard(`{Shift>}${forward}${back}{/Shift}`);
        expect([document.activeElement, open()]).toEqual([one("noted"), ["noted"]]);
      });
    });
});
