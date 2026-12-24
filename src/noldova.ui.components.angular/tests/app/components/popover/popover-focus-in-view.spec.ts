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

import { PopoverTriggerDirective } from "../../../../src/app/components/popover/popover-trigger.directive";
import { PopoverDirective } from "../../../../src/app/components/popover/popover.directive";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";

@Component({
  imports: [PopoverDirective, PopoverTriggerDirective],
  template: `
    <button type="button" class="trigger" style="position: fixed; top: 20px; left: 20px;" [nolPopoverTrigger]="card">Open</button>
    <ng-template #card>
      <div nolPopover label="Card" class="card">
        <div class="wide" style="flex: none; overflow-x: auto;">
          <div style="display: flex; justify-content: space-between; width: 2000px;">
            <button type="button" class="aside">Aside</button>
            <button type="button" class="far">Far</button>
          </div>
        </div>
        @for (control of controls(); track control) {
          <button type="button" style="flex: none; height: 24px;" [class]="'control-' + control">Control {{ control }}</button>
        }
      </div>
    </ng-template>
  `
})
class PopoverFocusHostComponent {
  public readonly controls = signal<readonly number[]>([]);
}

class HeightCase {
  public constructor(public readonly name: string, public readonly count: number, public readonly isWhole: boolean) {
  }
}

describe("A popover whose window gets shorter", () => {
  const [width, height] = [window.innerWidth, window.innerHeight];
  let fixture: ComponentFixture<PopoverFocusHostComponent>;

  afterEach(async () => {
    fixture.destroy();
    AppearanceFixture.reset();
    await page.viewport(width, height);
  });

  const card = (): HTMLElement => DomFixture.one(document, ".card");

  async function settledAsync(): Promise<void> {
    await LayoutSettleFixture.settledAsync("the popover's place and scroll", () => JSON.stringify([card().getBoundingClientRect(), card().scrollTop]),
      () => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
  }

  async function openAsync(count: number, focused: string): Promise<HTMLElement> {
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(PopoverFocusHostComponent);
    fixture.componentInstance.controls.set(Array.from({ length: count }, (_, index) => index));
    await fixture.whenStable();
    await userEvent.click(DomFixture.one(DomFixture.host(fixture), ".trigger"));
    await DomChangeFixture.untilAsync(() => expect(document.querySelector(".card")).not.toBeNull());
    const control = DomFixture.one(card(), focused);
    control.focus();
    await settledAsync();
    return control;
  }

  function isInView(control: HTMLElement): boolean {
    const [box, around] = [control.getBoundingClientRect(), card().getBoundingClientRect()];
    return box.top >= around.top && box.bottom <= around.bottom;
  }

  for (const { name, count, isWhole } of [new HeightCase("fitted", 12, true), new HeightCase("scrolled before", 60, false)])
    it(`keeps the focused control in view, in one that ${name}`, async () => {
      const control = await openAsync(count, ".control-11");
      const before = [card().scrollHeight === card().clientHeight, isInView(control)];
      await page.viewport(width, 240);
      await settledAsync();

      expect([...before, card().scrollHeight > card().clientHeight, isInView(control)]).toEqual([isWhole, true, true, true]);
    });

  it("stays where the reader scrolled it, down or sideways", async () => {
    await openAsync(60, ".aside");
    const wide = DomFixture.one(card(), ".wide");
    wide.scrollLeft = 400;
    await settledAsync();
    await page.viewport(width, 300);
    await settledAsync();
    const sideways = wide.scrollLeft;
    card().scrollTop = 500;
    await settledAsync();
    await page.viewport(width, 240);
    await settledAsync();

    expect([sideways, wide.scrollLeft, card().scrollTop]).toEqual([400, 400, 500]);
  });

  it("stays where the reader scrolled it sideways when the window's resize is told before that scroll", async () => {
    await openAsync(60, ".far");
    const wide = DomFixture.one(card(), ".wide");
    const atFarEnd = wide.scrollLeft;
    wide.scrollLeft = 0;
    window.dispatchEvent(new Event("resize"));
    const atOnce = wide.scrollLeft;
    await settledAsync();

    expect(atFarEnd).toBeGreaterThan(0);
    expect([atOnce, wide.scrollLeft]).toEqual([0, 0]);
  });

  it("stays where the reader scrolled it back from a control at its far end", async () => {
    await openAsync(60, ".far");
    const wide = DomFixture.one(card(), ".wide");
    const atFarEnd = wide.scrollLeft;
    wide.scrollLeft = 0;
    await settledAsync();
    await page.viewport(width, 300);
    await settledAsync();

    expect(atFarEnd).toBeGreaterThan(0);
    expect(wide.scrollLeft).toBe(0);
  });
});
