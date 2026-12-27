/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { MenuItemComponent } from "../../../../src/app/components/menu/menu-item.component";
import { MenuTriggerDirective } from "../../../../src/app/components/menu/menu-trigger.directive";
import { MenuComponent } from "../../../../src/app/components/menu/menu.component";
import { PopoverDirective } from "../../../../src/app/components/popover/popover.directive";
import { PopoverTriggerDirective } from "../../../../src/app/components/popover/popover-trigger.directive";
import { PopoverOpening } from "../../../../src/app/enums/popover-opening";
import { OverlaySide } from "../../../../src/app/models/overlay-side";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [MenuComponent, MenuItemComponent, MenuTriggerDirective, PopoverDirective, PopoverTriggerDirective],
  template: `
    <button type="button" class="before">Before</button>
    <button type="button" class="owner" [nolPopoverTrigger]="card" [nolPopoverOpenOn]="hover" [nolPopoverSide]="below">Work</button>
    <button type="button" class="after">After</button>
    <ng-template #card>
      <div nolPopover label="Work">
        <button type="button" class="more" [nolMenuTriggerFor]="actions">More</button>
      </div>
    </ng-template>
    <ng-template #actions>
      <nol-menu>
        <button nol-menu-item class="first" label="Copy link"></button>
        <button nol-menu-item class="second" label="Take away" (triggered)="taken = taken + 1"></button>
      </nol-menu>
    </ng-template>
  `
})
class CardMenuHostComponent {
  public readonly hover: PopoverOpening = PopoverOpening.Hover;
  public readonly below: OverlaySide = OverlaySide.below;
  public taken: number = 0;
}

describe("A menu in a hover card", () => {
  let fixture: ComponentFixture<CardMenuHostComponent>;

  const button = (name: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), `.${name}`);
  const isCardOpen = (): boolean => !Object.isNull(document.querySelector(".nol-popover"));
  const isMenuOpen = (): boolean => !Object.isNull(document.querySelector(".cdk-overlay-container .first"));
  const focused = (): string => document.activeElement?.className ?? String.empty;

  async function openMenuAsync(): Promise<void> {
    await userEvent.keyboard("{Enter}");
    await fixture.whenStable();
    await DomChangeFixture.untilAsync(() => expect(focused()).toContain("first"));
  }

  beforeEach(async () => {
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(CardMenuHostComponent);
    await fixture.whenStable();
    button("before").focus();
    await userEvent.tab();
    await fixture.whenStable();
    await userEvent.keyboard("{Enter}");
    await DomChangeFixture.untilAsync(() => expect(focused()).toContain("nol-popover"));
    await userEvent.tab();
    expect(focused()).toContain("more");
  });

  afterEach(() => {
    fixture.destroy();
    AppearanceFixture.reset();
  });

  it("keeps a card the keyboard opened while its menu has the focus, and on the Escape that closes the menu", async () => {
    await openMenuAsync();
    const whileOpen = [isCardOpen(), isMenuOpen()];
    await userEvent.keyboard("{Escape}");
    await fixture.whenStable();
    const afterEscape = [isCardOpen(), isMenuOpen()];
    const returned = focused();
    await userEvent.keyboard("{Escape}");
    await fixture.whenStable();

    expect([whileOpen, afterEscape, isCardOpen()]).toEqual([[true, true], [true, false], false]);
    expect(returned).toContain("more");
    expect(document.activeElement).toBe(button("owner"));
  });

  it("keeps the card after a choice in its menu, with the focus back on the menu's control, and closes once the focus leaves the card", async () => {
    await openMenuAsync();
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await fixture.whenStable();
    const afterChoice = [isCardOpen(), isMenuOpen(), fixture.componentInstance.taken];
    const returned = focused();
    button("after").focus();
    await fixture.whenStable();

    expect(afterChoice).toEqual([true, false, 1]);
    expect(returned).toContain("more");
    expect(isCardOpen()).toBe(false);
  });
});
