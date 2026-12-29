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
import { MenuTriggerDirective } from "../../../../src/app/components/menu/menu-trigger.directive";
import { MenuComponent } from "../../../../src/app/components/menu/menu.component";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [MenuComponent, MenuGroupComponent, MenuItemComponent, MenuTriggerDirective],
  template: `
    <button type="button" class="trigger" [nolMenuTriggerFor]="exports">Export</button>
    <ng-template #exports>
      <nol-menu class="exports">
        <button nol-menu-item class="plain" label="As a page" (triggered)="chosen.push('plain')"></button>
        <button nol-menu-item class="kept" label="Include the pictures" [checkbox]="true" [checked]="isOn()" [isKeepingMenuOpen]="isKeeping()"
          (triggered)="toggle('kept')"></button>
        <nol-menu-group label="Notes">
          <button nol-menu-item class="grouped" label="Include the notes" [checkbox]="true" [checked]="isOn()" [isKeepingMenuOpen]="true"
            (triggered)="toggle('grouped')"></button>
          <button nol-menu-item class="disabled" label="Include the drafts" [disabled]="true" [isKeepingMenuOpen]="true"
            (triggered)="toggle('disabled')"></button>
        </nol-menu-group>
        <button nol-menu-item class="parent" label="More" [nolMenuTriggerFor]="more"></button>
      </nol-menu>
    </ng-template>
    <ng-template #more>
      <nol-menu class="more">
        <button nol-menu-item class="nested" label="Include the index" [checkbox]="true" [checked]="isOn()" [isKeepingMenuOpen]="true"
          (triggered)="toggle('nested')"></button>
      </nol-menu>
    </ng-template>
  `
})
class KeptOpenHostComponent {
  public readonly isOn: WritableSignal<boolean> = signal(false);
  public readonly isKeeping: WritableSignal<boolean> = signal(true);
  public readonly chosen: string[] = [];

  public toggle(name: string): void {
    this.chosen.push(name);
    this.isOn.set(!this.isOn());
  }
}

describe("MenuItemComponent that keeps its menu open", () => {
  let fixture: ComponentFixture<KeptOpenHostComponent>;

  const row = (name: string): HTMLElement => DomFixture.one(document, `.cdk-overlay-container .${name}`);
  const menus = (): readonly string[] =>
    [...document.querySelectorAll(".cdk-overlay-container nol-menu")].map(t => t.classList.contains("more") ? "more" : "exports");
  const expectOnAsync = (name: string, isOn: boolean): Promise<void> => DomChangeFixture.untilAsync(() => {
    expect(row(name).getAttribute("aria-checked")).toBe(String(isOn));
    expect(getComputedStyle(DomFixture.one(row(name), ".nol-menu-item-check")).visibility).toBe(isOn ? "visible" : "hidden");
  });

  beforeEach(async () => {
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(KeptOpenHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    DomFixture.one(document, ".trigger").focus();
    await userEvent.keyboard("{Enter}");
    await DomChangeFixture.untilAsync(() => expect(document.activeElement).toBe(row("plain")));
  });

  afterEach(() => {
    fixture.destroy();
    AppearanceFixture.reset();
  });

  for (const name of ["kept", "grouped"])
    it(`runs the ${name} row by a click, Enter and Space, with the menu open, the focus on it and its check mark changed`, async () => {
      await userEvent.click(row(name));
      await expectOnAsync(name, true);
      expect(document.activeElement).toBe(row(name));
      await userEvent.keyboard("{Enter}");
      await expectOnAsync(name, false);
      await userEvent.keyboard(" ");
      await expectOnAsync(name, true);

      expect(fixture.componentInstance.chosen).toEqual([name, name, name]);
      expect(document.activeElement).toBe(row(name));
      expect(menus()).toEqual(["exports"]);
    });

  it("keeps a submenu and its parent open", async () => {
    row("parent").focus();
    await userEvent.keyboard("{ArrowRight}");
    await DomChangeFixture.untilAsync(() => expect(document.activeElement).toBe(row("nested")));
    await userEvent.keyboard("{Enter}");
    await expectOnAsync("nested", true);

    expect(menus()).toEqual(["exports", "more"]);
    expect(document.activeElement).toBe(row("nested"));
  });

  it("runs nothing while the row is disabled", async () => {
    row("disabled").focus();
    await userEvent.keyboard("{Enter}");
    row("disabled").click();

    expect(fixture.componentInstance.chosen).toEqual([]);
    expect(menus()).toEqual(["exports"]);
  });

  it("closes the menu once the input is false, as every other row does", async () => {
    fixture.componentInstance.isKeeping.set(false);
    await fixture.whenStable();
    await userEvent.click(row("kept"));
    await DomChangeFixture.untilAsync(() => expect(menus()).toEqual([]));

    expect(fixture.componentInstance.chosen).toEqual(["kept"]);
    expect(document.activeElement).toBe(DomFixture.one(document, ".trigger"));
  });

  it("closes the menu when another row is chosen after it", async () => {
    await userEvent.click(row("kept"));
    await expectOnAsync("kept", true);
    await userEvent.click(row("plain"));
    await DomChangeFixture.untilAsync(() => expect(menus()).toEqual([]));

    expect(fixture.componentInstance.chosen).toEqual(["kept", "plain"]);
  });
});
