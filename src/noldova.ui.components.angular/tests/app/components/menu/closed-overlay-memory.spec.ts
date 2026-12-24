/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { DialogRef } from "@angular/cdk/dialog";
import { Component, inject, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import type {} from "@vitest/browser-playwright";
import { type Locator, cdp, page, userEvent } from "vitest/browser";

import { DialogComponent } from "../../../../src/app/components/dialog/dialog.component";
import { ContextMenuTriggerDirective } from "../../../../src/app/components/menu/context-menu-trigger.directive";
import { MenuItemComponent } from "../../../../src/app/components/menu/menu-item.component";
import { MenuTriggerDirective } from "../../../../src/app/components/menu/menu-trigger.directive";
import { MenuComponent } from "../../../../src/app/components/menu/menu.component";
import { PopoverTriggerDirective } from "../../../../src/app/components/popover/popover-trigger.directive";
import { PopoverDirective } from "../../../../src/app/components/popover/popover.directive";
import { TooltipDirective } from "../../../../src/app/components/tooltip/tooltip.directive";
import { DialogService } from "../../../../src/app/services/dialog.service";
import { TooltipFixture } from "../../../../src/testing/models/tooltip-fixture";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [DialogComponent],
  template: `<nol-dialog title="Details"><button type="button" class="surface" (click)="reference.close()">Done</button></nol-dialog>`
})
class MemoryDialogComponent {
  protected readonly reference: DialogRef = inject(DialogRef);
}

@Component({
  selector: "test-memory-view",
  imports: [ContextMenuTriggerDirective, MenuComponent, MenuItemComponent, MenuTriggerDirective, PopoverDirective, PopoverTriggerDirective, TooltipDirective],
  template: `
    <button type="button" class="menu" [nolMenuTriggerFor]="rows">Menu</button>
    <button type="button" class="context" [nolContextMenuTriggerFor]="rows">Context</button>
    <button type="button" class="popover" [nolPopoverTrigger]="card">Popover</button>
    <button type="button" class="tooltip" nolTooltip="Hint">Tooltip</button>
    <button type="button" class="dialog" (click)="openDialog()">Dialog</button>
    <ng-template #rows><nol-menu><button nol-menu-item class="surface" label="Rename"></button></nol-menu></ng-template>
    <ng-template #card><div nolPopover label="Card" class="surface">Card <button type="button">Rename card</button></div></ng-template>
  `
})
class MemoryViewComponent {
  private readonly dialogs: DialogService = inject(DialogService);

  protected openDialog(): void {
    this.dialogs.open(MemoryDialogComponent);
  }
}

@Component({
  imports: [ContextMenuTriggerDirective, MemoryViewComponent, MenuComponent, MenuItemComponent, MenuTriggerDirective],
  template: `
    <button type="button" class="elsewhere">Elsewhere</button>
    <button type="button" class="staying-menu" [nolMenuTriggerFor]="staying">Staying menu</button>
    <button type="button" class="staying-context" [nolContextMenuTriggerFor]="staying">Staying context</button>
    <ng-template #staying><nol-menu><button nol-menu-item class="surface" label="Staying"></button></nol-menu></ng-template>
    @if (isShown()) { <test-memory-view /> }
  `
})
class MemoryHostComponent {
  public readonly isShown = signal(true);
}

describe("A closed overlay", () => {
  let fixture: ComponentFixture<MemoryHostComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [TooltipFixture.atOnce] });
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(MemoryHostComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    fixture.destroy();
    AppearanceFixture.reset();
  });

  const one = (selector: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), selector);
  // A closed dialog's backdrop fades out, and holds what it covered until then.
  const surfaces = (): number => document.querySelectorAll(".surface, nol-tooltip, .cdk-overlay-backdrop").length;

  // Vitest keeps each element a test hands it, so the test names the button instead.
  const button = (name: string): Locator => page.getByRole("button", { name, exact: true });

  async function openAsync(kind: string): Promise<void> {
    if (kind === "Tooltip")
      await userEvent.hover(button(kind));
    else
      await userEvent.click(button(kind), { button: kind === "Context" ? "right" : "left" });
    await DomChangeFixture.untilAsync(() => expect(surfaces()).toBeGreaterThan(0));
  }

  async function closeAsync(kind: string): Promise<void> {
    if (kind === "Tooltip")
      await userEvent.unhover(button(kind));
    else if (kind === "Dialog")
      await userEvent.click(button("Done"));
    else
      await userEvent.keyboard("{Escape}");
    await DomChangeFixture.untilAsync(() => expect(surfaces()).toBe(0));
  }

  function focusInside(): WeakRef<Element> {
    const control = DomFixture.one(document, "button.surface, .surface button");
    control.focus();
    return new WeakRef<Element>(control);
  }

  // The browser and the CDK remember the last element pressed or focused, so another one is pressed first.
  async function leaveAsync(): Promise<WeakRef<Element>> {
    const view = new WeakRef<Element>(one("test-memory-view"));
    await userEvent.click(button("Elsewhere"));
    fixture.componentInstance.isShown.set(false);
    await fixture.whenStable();
    return view;
  }

  async function isCollectedAsync(view: WeakRef<Element>): Promise<boolean> {
    for (let attempt = 0; attempt < 50; attempt++) {
      await cdp().send("HeapProfiler.collectGarbage");
      if (Object.isUndefined(view.deref()))
        return true;
    }
    return false;
  }

  for (const kind of ["nothing", "Menu", "Context", "Popover", "Tooltip", "Dialog"])
    it(`lets go of the view it opened from once that view is gone, after ${kind}`, async () => {
      if (kind !== "nothing") {
        await openAsync(kind);
        await closeAsync(kind);
      }

      expect(await isCollectedAsync(await leaveAsync())).toBe(true);
    });

  for (const kind of ["Menu", "Context", "Popover"])
    it(`lets go of its own elements while its trigger stays, after ${kind} closed with the focus in it`, async () => {
      await openAsync(kind);
      const control = focusInside();
      await closeAsync(kind);
      await userEvent.click(button("Elsewhere"));

      expect(await isCollectedAsync(control)).toBe(true);
    });

  it("lets go of the view it opened from when that view goes while its menu is open", async () => {
    const view = new WeakRef<Element>(one("test-memory-view"));
    await openAsync("Menu");
    fixture.componentInstance.isShown.set(false);
    await fixture.whenStable();
    await DomChangeFixture.untilAsync(() => expect(surfaces()).toBe(0));
    await userEvent.click(button("Elsewhere"));

    expect(await isCollectedAsync(view)).toBe(true);
  });

  // Opened from code, with the focus in it, no click outside closes the menu open before, so only the triggers' shared tracker does.
  function triggerOf(name: string): ContextMenuTriggerDirective | MenuTriggerDirective {
    const { injector } = fixture.debugElement.query(By.css(`.${name}`));
    return name.endsWith("context") ? injector.get(ContextMenuTriggerDirective) : injector.get(MenuTriggerDirective);
  }

  function open(name: string): void {
    const trigger = triggerOf(name);
    if (trigger instanceof ContextMenuTriggerDirective)
      trigger.open(new DOMRect(200, 200, 0, 0), "program");
    else
      trigger.openFocusing("program");
  }

  for (const first of ["menu", "context"])
    it(`closes the menu open before when code opens another one, also once the first one's view is gone, ${first} first`, async () => {
      const [next, last] = [first === "menu" ? "staying-context" : "staying-menu", `staying-${first}`];
      const firstTrigger = triggerOf(first);
      open(first);
      open(next);
      const afterNext = [firstTrigger.isOpen(), triggerOf(next).isOpen()];
      fixture.componentInstance.isShown.set(false);
      await fixture.whenStable();
      const afterGone = triggerOf(next).isOpen();
      open(last);

      expect([afterNext, afterGone, triggerOf(next).isOpen(), triggerOf(last).isOpen()]).toEqual([[false, true], true, false, true]);
    });

  it("closes a context menu that code opened twice when another menu opens", () => {
    open("context");
    open("context");
    const afterTwice = triggerOf("context").isOpen();
    open("staying-menu");

    expect([afterTwice, triggerOf("context").isOpen(), triggerOf("staying-menu").isOpen()]).toEqual([true, false, true]);
  });
});
