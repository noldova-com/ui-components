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

import { ContextMenuTriggerDirective } from "../../../../src/app/components/menu/context-menu-trigger.directive";
import { MenuItemComponent } from "../../../../src/app/components/menu/menu-item.component";
import { MenuTriggerDirective } from "../../../../src/app/components/menu/menu-trigger.directive";
import { MenuComponent } from "../../../../src/app/components/menu/menu.component";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";

@Component({
  imports: [ContextMenuTriggerDirective, MenuComponent, MenuItemComponent, MenuTriggerDirective],
  template: `
    <button type="button" class="menu" style="position: fixed; top: 20px; left: 20px;" [nolMenuTriggerFor]="long">Menu</button>
    <button type="button" class="submenu" style="position: fixed; top: 20px; left: 120px;" [nolMenuTriggerFor]="short">Submenu</button>
    <button type="button" class="context" style="position: fixed; top: 20px; left: 220px;" [nolContextMenuTriggerFor]="long">Context</button>
    <ng-template #short>
      <nol-menu><button nol-menu-item class="more" label="More" [nolMenuTriggerFor]="long"></button></nol-menu>
    </ng-template>
    <ng-template #long>
      <nol-menu class="long">
        @for (row of rows(); track row) {
          <button nol-menu-item [class]="'row-' + row" [label]="'Row ' + row + (row === 3 ? added() : '')" [checked]="checked() === null ? null : checked() === row"></button>
        }
      </nol-menu>
    </ng-template>
  `
})
class ScrollingMenuHostComponent {
  public readonly rows = signal(Array.from({ length: 60 }, (_, index) => index));
  public readonly checked = signal<number | null>(null);
  public readonly added = signal("");
}

class OpeningCase {
  public constructor(public readonly kind: string, public readonly keys: string) {
  }
}

describe("A menu longer than its room", () => {
  let fixture: ComponentFixture<ScrollingMenuHostComponent>;

  afterEach(() => {
    fixture.destroy();
    AppearanceFixture.reset();
  });

  async function createAsync(checked: number | null = null): Promise<void> {
    fixture = TestBed.createComponent(ScrollingMenuHostComponent);
    fixture.componentInstance.checked.set(checked);
    await fixture.whenStable();
  }

  async function openAsync(kind: string, keys: string): Promise<void> {
    DomFixture.one(DomFixture.host(fixture), `.${kind}`).focus();
    await userEvent.keyboard(keys);
    await DomChangeFixture.untilAsync(() => expect(document.activeElement?.closest("nol-menu.long") ?? null).not.toBeNull());
  }

  // Where the focused row is, and how far it reaches past its menu's edges.
  async function focusedAsync(): Promise<string> {
    await LayoutSettleFixture.settledAsync("the menu's place and scroll", () => JSON.stringify(document.activeElement?.getBoundingClientRect() ?? null),
      () => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
    const menu = DomFixture.one(document, "nol-menu.long");
    const row = DomFixture.one(menu, ":focus").getBoundingClientRect();
    const box = menu.getBoundingClientRect();
    const name = [...DomFixture.one(menu, ":focus").classList].find(t => t.startsWith("row-"));
    expect(menu.scrollHeight).toBeGreaterThan(menu.clientHeight);
    return `${name} ${row.top >= box.top && row.bottom <= box.bottom ? "in view" : `cut: ${row.top - box.top} from the top, ${box.bottom - row.bottom} from the bottom`}`;
  }

  const kinds = [new OpeningCase("menu", "{Enter}"), new OpeningCase("submenu", "{Enter}{ArrowRight}"), new OpeningCase("context", "{Shift>}{F10}{/Shift}")];

  for (const theme of AppearanceFixture.themes)
    for (const mode of AppearanceFixture.modes)
      for (const { kind, keys } of kinds)
        it(`keeps the row with the keyboard focus in view, ${kind}, ${theme.id} ${mode}`, async () => {
          AppearanceFixture.apply(theme, mode);
          await createAsync();
          await openAsync(kind, keys);
          const seen = [await focusedAsync()];
          for (const key of ["{End}", "{Home}", "{ArrowUp}", "{ArrowUp}", "{ArrowDown}", "{ArrowDown}", "{ArrowDown>45/}", "{ArrowUp>40/}"]) {
            await userEvent.keyboard(key);
            seen.push(await focusedAsync());
          }

          expect(seen).toEqual(["row-0", "row-59", "row-0", "row-59", "row-58", "row-59", "row-0", "row-45", "row-5"].map(t => `${t} in view`));
        });

  it("keeps the row with the keyboard focus in view in a submenu the pointer opened", async () => {
    AppearanceFixture.apply();
    await createAsync();
    await userEvent.click(DomFixture.one(DomFixture.host(fixture), ".submenu"));
    await DomChangeFixture.untilAsync(() => expect(document.querySelector("nol-menu .more")).not.toBeNull());
    await userEvent.click(DomFixture.one(document, "nol-menu .more"));
    await DomChangeFixture.untilAsync(() => expect(document.querySelector("nol-menu.long")).not.toBeNull());
    DomFixture.one(document, "nol-menu.long .row-0").focus();
    const seen: string[] = [];
    for (const key of ["{ArrowDown>25/}", "{End}", "{Home}"]) {
      await userEvent.keyboard(key);
      seen.push(await focusedAsync());
    }

    expect(seen).toEqual(["row-25 in view", "row-59 in view", "row-0 in view"]);
  });

  for (const { kind, keys } of kinds)
    it(`keeps its scroll and the row with the keyboard focus in view when it is placed again, ${kind}`, async () => {
      AppearanceFixture.apply();
      await createAsync();
      await openAsync(kind, `${keys}{End}{ArrowUp>5/}`);
      const seen = [await focusedAsync()];
      const menu = DomFixture.one(document, "nol-menu.long");
      const top = menu.scrollTop;
      fixture.componentInstance.added.set(" with a much longer name than before");
      await fixture.whenStable();
      seen.push(await focusedAsync());
      const afterRow = menu.scrollTop;
      window.dispatchEvent(new Event("resize"));
      seen.push(await focusedAsync());

      expect([...seen, afterRow, menu.scrollTop]).toEqual(["row-54 in view", "row-54 in view", "row-54 in view", top, top]);
    });

  for (const { kind, keys } of kinds)
    it(`keeps the row with the keyboard focus in view when the window gets shorter, ${kind}`, async () => {
      const [width, height] = [window.innerWidth, window.innerHeight];
      AppearanceFixture.apply();
      await createAsync();
      await openAsync(kind, `${keys}{ArrowDown>12/}`);
      const before = await focusedAsync();
      try {
        await page.viewport(width, 240);

        expect([before, await focusedAsync()]).toEqual(["row-12 in view", "row-12 in view"]);
      }
      finally {
        await page.viewport(width, height);
      }
    });

  for (const { kind, keys } of kinds)
    it(`keeps the row with the keyboard focus in view when the window gets too short for a menu that fitted, ${kind}`, async () => {
      const [width, height] = [window.innerWidth, window.innerHeight];
      AppearanceFixture.apply();
      await createAsync();
      fixture.componentInstance.rows.update(t => t.slice(0, 14));
      await openAsync(kind, `${keys}{ArrowDown>12/}`);
      const menu = DomFixture.one(document, "nol-menu.long");
      const isWhole = menu.scrollHeight === menu.clientHeight;
      try {
        await page.viewport(width, 240);

        expect([isWhole, await focusedAsync()]).toEqual([true, "row-12 in view"]);
      }
      finally {
        await page.viewport(width, height);
      }
    });

  for (const { kind, keys } of kinds)
    it(`stays where the reader scrolled it when the window gets shorter, ${kind}`, async () => {
      const [width, height] = [window.innerWidth, window.innerHeight];
      AppearanceFixture.apply();
      await createAsync();
      await openAsync(kind, keys);
      await focusedAsync();
      const menu = DomFixture.one(document, "nol-menu.long");
      menu.scrollTop = 300;
      try {
        await page.viewport(width, 240);
        await focusedAsync();

        expect(menu.scrollTop).toBe(300);
      }
      finally {
        await page.viewport(width, height);
      }
    });

  // In a frame with both, the browser tells of the window's new size before it tells of the scroll.
  for (const { kind, keys } of kinds)
    it(`stays where the reader scrolled it when the window's resize is told before that scroll, ${kind}`, async () => {
      AppearanceFixture.apply();
      await createAsync();
      await openAsync(kind, keys);
      await focusedAsync();
      const menu = DomFixture.one(document, "nol-menu.long");
      menu.scrollTop = 300;
      window.dispatchEvent(new Event("resize"));
      const atOnce = menu.scrollTop;
      await focusedAsync();

      expect([atOnce, menu.scrollTop]).toEqual([300, 300]);
    });

  // The browser first tells a new menu's size after the frame's callbacks, so nothing has told of the menu yet when this scroll comes.
  it("stays where the reader scrolled it when the window's resize is told in the turn a context menu opened in", async () => {
    AppearanceFixture.apply();
    await createAsync();
    const trigger = DomFixture.one(DomFixture.host(fixture), ".context");
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "F10", shiftKey: true, bubbles: true, cancelable: true }));
    const menu = DomFixture.one(document, "nol-menu.long");
    const isFocused = menu.contains(document.activeElement);
    menu.scrollTop = 300;
    window.dispatchEvent(new Event("resize"));
    const atOnce = menu.scrollTop;
    await focusedAsync();

    expect([isFocused, atOnce, menu.scrollTop]).toEqual([true, 300, 300]);
  });

  it("keeps the row with the keyboard focus in view when the window's resize is told before a scroll that left the row there", async () => {
    const [width, height] = [window.innerWidth, window.innerHeight];
    AppearanceFixture.apply();
    await createAsync();
    await openAsync("menu", "{Enter}{ArrowDown>12/}");
    await focusedAsync();
    DomFixture.one(document, "nol-menu.long").scrollTop = 20;
    window.dispatchEvent(new Event("resize"));
    const before = await focusedAsync();
    try {
      await page.viewport(width, 240);

      expect([before, await focusedAsync()]).toEqual(["row-12 in view", "row-12 in view"]);
    }
    finally {
      await page.viewport(width, height);
    }
  });

  // The browser focuses the row again as the reader comes back to the window from another.
  it("stays where the reader scrolled it when the focus comes back to its row before the window gets shorter", async () => {
    const [width, height] = [window.innerWidth, window.innerHeight];
    AppearanceFixture.apply();
    await createAsync();
    await openAsync("menu", "{Enter}");
    const menu = DomFixture.one(document, "nol-menu.long");
    menu.scrollTop = 300;
    await focusedAsync();
    DomFixture.one(menu, ":focus").dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    try {
      await page.viewport(width, 240);
      await focusedAsync();

      expect(menu.scrollTop).toBe(300);
    }
    finally {
      await page.viewport(width, height);
    }
  });

  it("shows its last row when it opens on it", async () => {
    AppearanceFixture.apply();
    await createAsync();
    await openAsync("menu", "{ArrowUp}");

    expect(await focusedAsync()).toBe("row-59 in view");
  });

  for (const { kind, keys } of kinds)
    it(`shows its checked row when it opens on it, ${kind}`, async () => {
      AppearanceFixture.apply();
      await createAsync(50);
      await openAsync(kind, keys);

      expect(await focusedAsync()).toBe("row-50 in view");
    });
});
