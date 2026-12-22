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

import { PopoverDirective } from "../../../../src/app/components/popover/popover.directive";
import { PopoverTriggerDirective } from "../../../../src/app/components/popover/popover-trigger.directive";
import { TooltipDirective } from "../../../../src/app/components/tooltip/tooltip.directive";
import { OverlayAlignment } from "../../../../src/app/enums/overlay-alignment";
import { PopoverOpening } from "../../../../src/app/enums/popover-opening";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import { OverlaySide } from "../../../../src/app/models/overlay-side";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";

@Component({
  imports: [PopoverDirective, PopoverTriggerDirective, TooltipDirective],
  styles: [`
    .row { position: fixed; display: flex; top: 5rem; left: 18rem; }
    .row > button { width: 2rem; height: 2rem; }
  `],
  template: `
    <button class="before" type="button">Before</button>
    <div class="row">
      @for (name of names; track name) {
        <button type="button" [class]="name" [nolPopoverTrigger]="card" [nolPopoverOpenOn]="hover" [nolPopoverSide]="below"
          [nolPopoverAlignment]="alignment" [nolPopoverPins]="true" (opened)="record()">{{ name }}</button>
        <ng-template #card>
          <div nolPopover [label]="name" style="--nol-popover-preferred-width: 16rem">
            <button type="button" class="inner" [nolPopoverTrigger]="child" [nolPopoverOpenOn]="hover">Details</button>
          </div>
        </ng-template>
      }
      <button type="button" class="hint" nolTooltip="More">?</button>
      <button type="button" class="owner" [nolPopoverTrigger]="details" [nolPopoverOpenOn]="hover">
        <span class="status" nolTooltip="On leave">!</span>
      </button>
      <ng-template #details><div nolPopover label="Details">Details</div></ng-template>
    </div>
    <ng-template #child><div nolPopover label="Child">More</div></ng-template>
  `
})
class HoverRowComponent {
  public readonly names: readonly string[] = ["A", "B", "C"];
  public readonly hover: PopoverOpening = PopoverOpening.Hover;
  public readonly below: OverlaySide = OverlaySide.below;
  public readonly counts: number[] = [];
  public alignment: OverlayAlignment = OverlayAlignment.Start;

  public record(): void {
    this.counts.push(document.querySelectorAll(".nol-popover").length);
  }
}

describe("Hover handoff", () => {
  let fixture: ComponentFixture<HoverRowComponent>;
  let time: TestTimeSource;

  const button = (name: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), `.${name}`);
  const cards = (): (string | null)[] => [...document.querySelectorAll(".nol-popover")].map(t => t.getAttribute("aria-label"));

  async function renderAsync(alignment: OverlayAlignment = OverlayAlignment.Start): Promise<void> {
    AppearanceFixture.apply();
    time = new TestTimeSource();
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: time }] });
    fixture = TestBed.createComponent(HoverRowComponent);
    fixture.componentInstance.alignment = alignment;
    await fixture.whenStable();
    await userEvent.hover(button("before"));
  }

  async function restAsync(): Promise<void> {
    time.advance(500);
    await fixture.whenStable();
    await new Promise(resolve => requestAnimationFrame(resolve));
  }

  async function edgeAsync(name: string): Promise<void> {
    const box = button(name).getBoundingClientRect();
    const x = fixture.componentInstance.alignment === OverlayAlignment.Start ? box.left + 2 : box.right - 2;
    await userEvent.hover(document.documentElement, { position: { x, y: box.bottom - 2 } });
    time.advance(0);
    await fixture.whenStable();
  }

  afterEach(() => {
    fixture.destroy();
    AppearanceFixture.reset();
  });

  for (const direction of [OverlayAlignment.Start, OverlayAlignment.End]) {
    it(`replaces each wide card only when its neighbour opens, aligned to ${direction}`, async () => {
      await renderAsync(direction);
      const names = direction === OverlayAlignment.Start ? ["A", "B", "C"] : ["C", "B", "A"];
      let previous: string | null = null;
      for (const name of names) {
        await edgeAsync(name);
        if (!Object.isNull(previous))
          expect(cards()).toEqual([previous]);
        await restAsync();
        expect(cards()).toEqual([name]);
        previous = name;
      }
      expect(fixture.componentInstance.counts).toEqual([1, 1, 1]);
    });
  }

  it("crosses a neighbour on the way to the first card and keeps that card for a nested trigger", async () => {
    await renderAsync();
    await edgeAsync("A");
    await restAsync();
    await edgeAsync("B");
    await userEvent.hover(DomFixture.one(document, ".nol-popover .inner"));
    await restAsync();
    expect(cards()).toEqual(["A", "Child"]);
  });

  for (const route of ["directly", "after opening the card"]) {
    it(`keeps the card when the pointer reaches a tooltip inside its trigger ${route}`, async () => {
      await renderAsync();
      if (route === "after opening the card") {
        await edgeAsync("owner");
        await restAsync();
        expect(cards()).toEqual(["Details"]);
      }
      await userEvent.hover(button("status"));
      await restAsync();
      expect(document.querySelector("nol-tooltip")?.textContent?.trim()).toBe("On leave");
      expect(cards()).toEqual(["Details"]);
    });
  }

  it("hands a card over to a tooltip only once the tooltip opens", async () => {
    await renderAsync();
    await edgeAsync("C");
    await restAsync();
    await edgeAsync("hint");
    expect(cards()).toEqual(["C"]);
    await restAsync();
    expect(document.querySelector("nol-tooltip")?.textContent?.trim()).toBe("More");
    expect(cards()).toEqual([]);
  });

  for (const hold of ["click", "keyboard"]) {
    it(`keeps a card held by ${hold} when another opens`, async () => {
      await renderAsync();
      if (hold === "click")
        await userEvent.click(button("A"));
      else {
        button("before").focus();
        await userEvent.tab();
      }
      await fixture.whenStable();
      expect(cards()).toEqual(["A"]);
      await edgeAsync("B");
      await restAsync();
      expect(cards()).toEqual(["A", "B"]);
    });
  }
});
