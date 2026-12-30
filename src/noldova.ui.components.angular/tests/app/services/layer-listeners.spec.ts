/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, viewChild } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import "@noldova/context.core";

import { DialogComponent } from "../../../src/app/components/dialog/dialog.component";
import { PopoverTriggerDirective } from "../../../src/app/components/popover/popover-trigger.directive";
import { PopoverDirective } from "../../../src/app/components/popover/popover.directive";
import { PopoverOpening } from "../../../src/app/enums/popover-opening";
import { ClockTokens } from "../../../src/app/models/clock-tokens";
import { TooltipTokens } from "../../../src/app/models/tooltip-tokens";
import { DialogService } from "../../../src/app/services/dialog.service";
import { LayerMoves } from "../../../src/app/services/layer-moves";
import { PanePresses } from "../../../src/app/services/pane-presses";
import { DomChangeFixture } from "../../fixtures/dom-change.fixture";
import { DomFixture } from "../../fixtures/dom.fixture";
import { TestTimeSource } from "../../fixtures/test-time-source";

@Component({
  imports: [PopoverDirective, PopoverTriggerDirective],
  template: `
    <button type="button" class="card" [nolPopoverTrigger]="card" [nolPopoverOpenOn]="hover" [nolPopoverPins]="true">Usage</button>
    <button type="button" #click class="click" [nolPopoverTrigger]="card">Details</button>
    <ng-template #card><div nolPopover label="Details"><input class="name" aria-label="Name" /></div></ng-template>
  `
})
class PopoverHostComponent {
  protected readonly hover: PopoverOpening = PopoverOpening.Hover;
  public readonly click = viewChild.required("click", { read: PopoverTriggerDirective });
}

@Component({ imports: [DialogComponent], template: `<nol-dialog title="Delete the note"></nol-dialog>` })
class WindowDialogComponent {
}

describe("What the kit listens to for an app's layer", () => {
  let time: TestTimeSource;
  let closing: (() => void)[];

  beforeEach(() => {
    time = new TestTimeSource();
    closing = [];
  });

  afterEach(() => {
    vi.restoreAllMocks();
    closing.forEach(t => t());
  });

  it.each(["hovered", "clicked", "opened without the focus"])("is no press in a popover that was %s, without a layer", async how => {
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: time }, { provide: TooltipTokens.restDelay, useValue: 0 }] });
    const fixture: ComponentFixture<PopoverHostComponent> = TestBed.createComponent(PopoverHostComponent);
    closing.push(() => fixture.destroy());
    await fixture.whenStable();
    const listeners = vi.spyOn(EventTarget.prototype, "addEventListener");
    if (how === "hovered") {
      DomFixture.oneOf(DomFixture.host(fixture), ".card", HTMLElement).dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
      time.advance(0);
    } else if (how === "clicked")
      DomFixture.oneOf(DomFixture.host(fixture), ".click", HTMLElement).click();
    else
      fixture.componentInstance.click().openWithoutFocus();
    await fixture.whenStable();
    const pane = DomFixture.oneOf(document, ".nol-popover-pane", HTMLElement);
    const timers = vi.spyOn(time, "after");
    const name = DomFixture.oneOf(pane, ".name", HTMLInputElement);
    name.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
    name.focus();
    name.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerType: "mouse" }));
    const pressEvents = listeners.mock.calls
      .filter(([type], i) => listeners.mock.contexts[i] === pane && type === "pointerdown" || ["pointerup", "pointercancel"].includes(type))
      .map(([type]) => type);

    expect([pressEvents, timers.mock.calls.length]).toEqual([[], 0]);
  });

  it("is nothing of a dialog's, without a layer", async () => {
    const moves = vi.spyOn(TestBed.inject(LayerMoves), "moved", "get");
    const listeners = vi.spyOn(EventTarget.prototype, "addEventListener");
    const dialog = TestBed.inject(DialogService).open(WindowDialogComponent);
    closing.push(() => dialog.close());
    await DomChangeFixture.untilAsync(() => expect(document.querySelector("nol-dialog")).not.toBeNull());
    const added = listeners.mock.calls.filter((_call, at) => listeners.mock.contexts[at] === dialog.overlayRef.backdropElement);

    expect(added.filter(([type, , options]) => type === "click" && typeof options === "object" && options?.capture === true)).toEqual([]);
    expect(moves).not.toHaveBeenCalled();
  });

  it("ends with the pane whose presses it follows", () => {
    const pane = document.body.appendChild(document.createElement("div"));
    const presses = new PanePresses(pane, time, () => undefined);
    closing.push(() => {
      presses.dispose();
      pane.remove();
    });
    const added = vi.spyOn(document, "addEventListener");
    for (const [target, type, pointerId] of [[pane, "pointerdown", 1], [pane, "pointerdown", 2], [document.body, "pointerup", 2]] as const)
      target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId }));
    presses.dispose();
    const signals = added.mock.calls.map(([, , options]) => typeof options === "object" ? options.signal : undefined);

    expect([signals.length, signals.every(t => t?.aborted === true)]).toEqual([4, true]);
  });
});
