/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { page, userEvent } from "vitest/browser";

import { IconButtonComponent } from "../../../../src/app/components/icon-button/icon-button.component";
import { MenuItemActionDirective } from "../../../../src/app/components/menu/menu-item-action.directive";
import { MenuItemRowComponent } from "../../../../src/app/components/menu/menu-item-row.component";
import { MenuItemComponent } from "../../../../src/app/components/menu/menu-item.component";
import { MenuTriggerDirective } from "../../../../src/app/components/menu/menu-trigger.directive";
import { MenuComponent } from "../../../../src/app/components/menu/menu.component";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import type { Theme } from "../../../../src/app/models/theme";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";

@Component({
  imports: [IconButtonComponent, MenuComponent, MenuItemActionDirective, MenuItemComponent, MenuItemRowComponent, MenuTriggerDirective],
  template: `
    <div [attr.dir]="direction()">
      <button type="button" class="trigger" style="position: fixed; top: 100px; left: 300px;" [nolMenuTriggerFor]="folders">Folders</button>
    </div>
    <ng-template #folders>
      <nol-menu class="folders" [minWidth]="20">
        <nol-menu-item-row class="main-row">
          <button nol-menu-item class="main" icon="folder" [label]="name()" note="Main" description="~/Projects/harbour" [disabled]="off()" (triggered)="ran.push('main')"></button>
          <button type="button" nol-icon-button nolMenuItemAction class="replace" icon="sync_alt" label="Replace the folder" (triggered)="ran.push('replace')"></button>
          <button type="button" nol-icon-button nolMenuItemAction class="open" icon="open_in_new" label="Show the folder" [disabled]="off()" (triggered)="ran.push('open')"></button>
        </nol-menu-item-row>
        <nol-menu-item-row class="extra-row">
          <button nol-menu-item class="extra" icon="folder" label="Tides"></button>
          <button type="button" nol-icon-button nolMenuItemAction class="show" icon="open_in_new" label="Open tides"></button>
        </nol-menu-item-row>
        <nol-menu-item-row>
          <button nol-menu-item class="more" label="More" [nolMenuTriggerFor]="submenu"></button>
          <button type="button" nol-icon-button nolMenuItemAction class="hide" icon="close" label="Hide more"></button>
        </nol-menu-item-row>
        <button nol-menu-item class="plain" label="Plain"></button>
        <nol-menu-item-row>
          <button nol-menu-item class="last" label="Last"></button>
          @if (!bare()) {
            <button type="button" nol-icon-button nolMenuItemAction class="drop" icon="close" label="Drop"></button>
          }
          @if (extended()) {
            <button type="button" nol-icon-button nolMenuItemAction class="first" icon="edit" label="First"></button>
            <button type="button" nol-icon-button nolMenuItemAction class="second" icon="add" label="Second"></button>
          }
        </nol-menu-item-row>
      </nol-menu>
    </ng-template>
    <ng-template #submenu>
      <nol-menu class="submenu">
        <nol-menu-item-row>
          <button nol-menu-item class="inner" label="Inner"></button>
          <button type="button" nol-icon-button nolMenuItemAction class="inner-action" icon="close" label="Close inner"></button>
        </nol-menu-item-row>
      </nol-menu>
    </ng-template>
  `
})
class MenuItemRowHostComponent {
  public readonly direction = signal<string | null>(null);
  public readonly name = signal("Harbour");
  public readonly off = signal(false);
  public readonly extended = signal(false);
  public readonly bare = signal(false);
  public readonly ran: string[] = [];
}

describe("MenuItemRowComponent", () => {
  const parts = ["trigger", "main", "replace", "open", "extra", "show", "more", "hide", "plain", "last", "drop", "first", "second", "inner", "inner-action"];
  const transparent = "rgba(0, 0, 0, 0)";
  let fixture: ComponentFixture<MenuItemRowHostComponent>;

  const find = (selector: string, within: ParentNode = document): HTMLElement => DomFixture.one(within, selector);
  const menu = (): HTMLElement | null => document.querySelector<HTMLElement>(".cdk-overlay-container nol-menu.folders");
  const focused = (): string | undefined => [...document.activeElement?.classList ?? []].find(t => parts.includes(t));
  const box = (selector: string): DOMRect => find(selector).getBoundingClientRect();
  const middle = (selector: string): number => (box(selector).top + box(selector).bottom) / 2;
  const fill = (selector: string): string => getComputedStyle(find(selector), "::before").backgroundColor;

  async function settledAsync(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function openAsync(theme: Theme = DefaultTheme.theme, mode: ThemeMode = ThemeMode.Light, direction: string | null = null): Promise<void> {
    AppearanceFixture.apply(theme, mode);
    fixture = TestBed.createComponent(MenuItemRowHostComponent);
    fixture.componentInstance.direction.set(direction);
    await settledAsync();
    find(".trigger", fixture.nativeElement).click();
    await settledAsync();
    await DomChangeFixture.untilAsync(() => expect(menu()).not.toBeNull());
    await LayoutSettleFixture.settledAsync("the menu's place", () => JSON.stringify(menu()?.getBoundingClientRect() ?? null),
      () => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
  }

  async function pressAsync(...keys: readonly string[]): Promise<(string | undefined)[]> {
    const reached: (string | undefined)[] = [];
    for (const key of keys) {
      await userEvent.keyboard(`{${key}}`);
      reached.push(focused());
    }
    return reached;
  }

  afterEach(async () => {
    fixture.destroy();
    AppearanceFixture.reset();
    await ForcedColorsFixture.resetAsync();
  });

  it("holds its row and each action as the menu's items, each named by its own label, the row's with its note", async () => {
    await openAsync();

    expect(page.getByRole("menuitem", { name: "Harbour Main ~/Projects/harbour", exact: true }).element()).toBe(find(".main"));
    expect(page.getByRole("menuitem", { name: "Replace the folder", exact: true }).element()).toBe(find(".replace"));
    expect(page.getByRole("menuitem", { name: "Show the folder", exact: true }).element()).toBe(find(".open"));
  });

  it("opens the menu on its first row, or on its last row by Up, never on an action", async () => {
    await openAsync();
    const first = focused();
    await pressAsync("Escape");
    await DomChangeFixture.untilAsync(() => expect(menu()).toBeNull());
    find(".trigger").focus();
    await userEvent.keyboard("{ArrowUp}");
    await DomChangeFixture.untilAsync(() => expect(menu()).not.toBeNull());
    await DomChangeFixture.untilAsync(() => expect(focused()).toBe("last"));

    expect(first).toBe("main");
  });

  it("moves by Down and Up through a row and its actions in their order, then to the next row", async () => {
    await openAsync();

    expect(await pressAsync("ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown", "ArrowUp", "ArrowUp", "ArrowUp", "ArrowUp"))
      .toEqual(["replace", "open", "extra", "show", "extra", "open", "replace", "main"]);
  });

  it("moves by Right into the actions and by Left back to the row, staying at either end", async () => {
    await openAsync();

    expect(await pressAsync("ArrowRight", "ArrowRight", "ArrowRight", "ArrowLeft", "ArrowLeft", "ArrowLeft"))
      .toEqual(["replace", "open", "open", "replace", "main", "main"]);
    expect(menu()).not.toBeNull();
  });

  it("swaps Right and Left in a right-to-left page, with the actions at the left", async () => {
    await openAsync(DefaultTheme.theme, ThemeMode.Light, "rtl");

    expect(await pressAsync("ArrowLeft", "ArrowLeft", "ArrowRight", "ArrowRight")).toEqual(["replace", "open", "replace", "main"]);
    expect(box(".open").right).toBeLessThan(box(".main .nol-menu-item-label").left);
  });

  it("leaves Right and Left with a modifier key alone", async () => {
    await openAsync();
    const reached: (string | undefined)[] = [];
    for (const modifier of ["Control", "Shift", "Alt", "Meta"]) {
      await userEvent.keyboard(`{${modifier}>}{ArrowRight}{/${modifier}}`);
      reached.push(focused());
    }

    expect(reached).toEqual(["main", "main", "main", "main"]);
  });

  it("opens a row's submenu by Right, and there goes from an action back to its row before Left closes the submenu", async () => {
    await openAsync();
    find(".more").focus();
    await userEvent.keyboard("{ArrowRight}");
    await DomChangeFixture.untilAsync(() => expect(focused()).toBe("inner"));
    const inside = await pressAsync("ArrowRight", "ArrowLeft");
    const stillOpen = !Object.isNull(document.querySelector("nol-menu.submenu"));
    await userEvent.keyboard("{ArrowLeft}");
    await DomChangeFixture.untilAsync(() => expect(focused()).toBe("more"));

    expect([inside, stillOpen, document.querySelector("nol-menu.submenu")]).toEqual([["inner-action", "inner"], true, null]);
    expect(await pressAsync("ArrowDown", "ArrowLeft")).toEqual(["hide", "more"]);
  });

  it("shows several actions that one condition of the owner's template adds, in their order, and makes room for them", async () => {
    await openAsync();
    const before = box(".last .nol-menu-item-body").right;
    fixture.componentInstance.extended.set(true);
    await settledAsync();
    find(".last").focus();

    expect(await pressAsync("ArrowRight", "ArrowRight", "ArrowRight", "ArrowRight")).toEqual(["drop", "first", "second", "second"]);
    AppearanceFixture.expectPixels(before - box(".last .nol-menu-item-body").right, 2 * (box(".first").width + AppearanceFixture.measureLook("space-1")));
    expect(box(".last .nol-menu-item-body").right).toBeLessThanOrEqual(box(".drop").left + 0.5);
  });

  it("finds an action by typing its label", async () => {
    await openAsync();
    await userEvent.keyboard("o");

    await DomChangeFixture.untilAsync(() => expect(focused()).toBe("show"));
  });

  for (const key of [null, "{Enter}", " "])
    it(`runs only the action and closes the menu, with the focus back on its trigger, on ${Object.isNull(key) ? "a click" : key === " " ? "Space" : "Enter"}`, async () => {
      await openAsync();
      if (Object.isNull(key))
        find(".replace").click();
      else {
        find(".replace").focus();
        await userEvent.keyboard(key);
      }
      await settledAsync();
      await DomChangeFixture.untilAsync(() => expect(menu()).toBeNull());

      expect([fixture.componentInstance.ran, focused()]).toEqual([["replace"], "trigger"]);
    });

  it("keeps a disabled action in its place, reached by the keys but inert, and gives a disabled row no fill from its actions", async () => {
    await openAsync();
    const before = box(".open").left;
    fixture.componentInstance.off.set(true);
    await settledAsync();
    const reached = await pressAsync("ArrowRight", "ArrowRight");
    await userEvent.keyboard("{Enter}");
    find(".open").click();
    await userEvent.hover(find(".replace"));
    await settledAsync();

    expect([reached, find(".open").getAttribute("aria-disabled"), fixture.componentInstance.ran, Object.isNull(menu())]).toEqual([["replace", "open"], "true", [], false]);
    AppearanceFixture.expectPixels(box(".open").left, before);
    expect(fill(".main")).toBe(transparent);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`stands on its label's line in columns, the last action's pad ending on the rows' trailing edge, and fills the whole row under a pointer on an action, in the ${theme.id} theme in ${mode} mode`, async () => {
        await openAsync(theme, mode);
        const pad = parseFloat(getComputedStyle(find(".open"), "::before").width);
        const trailing = box(".main").right - AppearanceFixture.measureLook("menu-item-inset") - AppearanceFixture.measureLook("menu-item-padding");

        AppearanceFixture.expectPixels(middle(".replace"), middle(".main .nol-menu-item-label"));
        AppearanceFixture.expectPixels(middle(".show"), middle(".extra .nol-menu-item-label"));
        AppearanceFixture.expectPixels(middle(".main .nol-menu-item-icon"), middle(".main .nol-menu-item-label"));
        AppearanceFixture.expectPixels((box(".open").left + box(".open").right + pad) / 2, trailing);
        AppearanceFixture.expectPixels(box(".show").left, box(".open").left);
        AppearanceFixture.expectPixels(box(".open").left - box(".replace").right, AppearanceFixture.measureLook("space-1"));
        AppearanceFixture.expectPixels(box(".extra").height, box(".plain").height);

        await userEvent.hover(find(".show"));
        await settledAsync();
        expect([fill(".extra"), fill(".plain")]).toEqual([AppearanceFixture.readColor(theme, mode, "hover"), transparent]);
        expect(fill(".show")).not.toBe(transparent);
      });

  it("outlines the row under a pointer on an action, and no other, under forced colors", async () => {
    await openAsync();
    await ForcedColorsFixture.activateAsync();
    await userEvent.hover(find(".show"));
    await settledAsync();

    expect([".extra", ".more", ".plain"].map(t => getComputedStyle(find(t), "::before").outlineStyle)).toEqual(["dashed", "none", "none"]);
  });

  it("gives a row whose only action is gone the trailing edge of a plain row", async () => {
    await openAsync();
    fixture.componentInstance.bare.set(true);
    await settledAsync();

    AppearanceFixture.expectPixels(box(".last .nol-menu-item-body").right, box(".plain .nol-menu-item-body").right);
  });

  it("runs the row on a click between two of its actions", async () => {
    await openAsync();
    const [before, after] = [box(".replace"), box(".open")];
    const hit = document.elementFromPoint((before.right + after.left) / 2, middle(".open"));

    expect(find(".main").contains(hit)).toBe(true);
  });

  for (const isForced of [false, true])
    it(`${isForced ? "outlines" : "fills"} neither the row nor the action a menu opens under a resting pointer, and both once the pointer moves${isForced ? ", under forced colors" : ""}`, async () => {
      await openAsync();
      if (isForced)
        await ForcedColorsFixture.activateAsync();
      const spot = { x: (box(".show").left + box(".show").right) / 2, y: middle(".show") };
      const marks = (): string[] => [".extra", ".show"].map(t => isForced ? getComputedStyle(find(t), "::before").outlineStyle : fill(t));
      const none = isForced ? "none" : transparent;
      await pressAsync("Escape");
      await DomChangeFixture.untilAsync(() => expect(menu()).toBeNull());
      await userEvent.hover(document.documentElement, { position: spot, force: true });
      await userEvent.keyboard("{Enter}");
      await DomChangeFixture.untilAsync(() => expect(menu()?.querySelector(".show")?.matches(":hover")).toBe(true));
      const resting = marks();
      await userEvent.hover(document.documentElement, { position: { x: spot.x + 2, y: spot.y + 2 }, force: true });
      await DomChangeFixture.untilAsync(() => expect(marks()).not.toContain(none));

      expect(resting).toEqual([none, none]);
    });

  it("draws a current row's actions in HighlightText under forced colors, their focus outline too, a disabled one in GrayText, and leaves a disabled current row's alone", async () => {
    await openAsync();
    find(".extra").setAttribute("aria-current", "true");
    find(".main").setAttribute("aria-current", "true");
    fixture.componentInstance.off.set(true);
    await settledAsync();
    await ForcedColorsFixture.activateAsync();
    const [text, gray] = [ForcedColorsFixture.resolve("HighlightText"), ForcedColorsFixture.resolve("GrayText")];
    find(".extra").focus();
    await pressAsync("ArrowRight");
    const enabled = getComputedStyle(find(".show")).color;
    const outline = getComputedStyle(find(".show"), "::before");
    const focus = [outline.outlineStyle, outline.outlineColor];
    find(".show").setAttribute("aria-disabled", "true");

    expect([enabled, focus, getComputedStyle(find(".show")).color]).toEqual([text, ["solid", text], gray]);
    expect(getComputedStyle(find(".replace")).color).not.toBe(text);
  });

  it("cuts a long label before its note, and both before the actions", async () => {
    await openAsync();
    fixture.componentInstance.name.set("A folder with a name much longer than its menu could ever be wide, whatever the window's width, since it goes on and on");
    menu()?.style.setProperty("width", "20rem");
    await settledAsync();

    AppearanceFixture.expectTruncates(find(".main .nol-menu-item-label"));
    expect(find(".main .nol-menu-item-note").scrollWidth).toBeLessThanOrEqual(find(".main .nol-menu-item-note").clientWidth);
    AppearanceFixture.expectPixels(box(".main .nol-menu-item-note").left - box(".main .nol-menu-item-label").right, AppearanceFixture.measureLook("menu-item-padding"));
    expect(box(".main .nol-menu-item-note").right).toBeLessThanOrEqual(box(".replace").left);
  });

  it("shows the note in the label size, as the description, smaller than its label", async () => {
    await openAsync();
    const size = (selector: string): number => parseFloat(getComputedStyle(find(selector)).fontSize);
    const small = size(".main .nol-menu-item-description");

    AppearanceFixture.expectPixels(small, AppearanceFixture.measureLook("text-label"));
    expect(size(".main .nol-menu-item-note")).toBe(small);
    expect(small).toBeLessThan(size(".main .nol-menu-item-label"));
  });

  it("shows the note as plain muted text on the label's line, without a chip", async () => {
    await openAsync();
    const note = find(".main .nol-menu-item-note");

    expect([note.textContent, getComputedStyle(note).color, document.querySelector(".main nol-chip")])
      .toEqual(["Main", AppearanceFixture.readColor(DefaultTheme.theme, ThemeMode.Light, "text-muted"), null]);
    AppearanceFixture.expectPixels(middle(".main .nol-menu-item-note"), middle(".main .nol-menu-item-label"));
  });
});
