/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { MenuItemComponent } from "../../../../src/app/components/menu/menu-item.component";
import { MenuTriggerDirective } from "../../../../src/app/components/menu/menu-trigger.directive";
import { MenuComponent } from "../../../../src/app/components/menu/menu.component";
import { TooltipDirective } from "../../../../src/app/components/tooltip/tooltip.directive";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { OverlaySide } from "../../../../src/app/models/overlay-side";
import { OverlayBoundsService } from "../../../../src/app/services/overlay-bounds.service";
import { TooltipFixture } from "../../../../src/testing/models/tooltip-fixture";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";

@Component({
  imports: [MenuComponent, MenuItemComponent, MenuTriggerDirective, TooltipDirective],
  template: `
    <button type="button" class="trigger" style="position: fixed; left: 6rem; box-sizing: border-box;" [style.top.px]="top()" [style.height.px]="height()" [nolMenuTriggerFor]="root">Open</button>
    <ng-template #root>
      <nol-menu class="root">
        <button nol-menu-item class="first" label="First" [nolMenuTriggerFor]="submenu"></button>
        <button nol-menu-item class="noted" label="Noted" [nolTooltip]="note" [nolTooltipSide]="beside"></button>
      </nol-menu>
    </ng-template>
    <ng-template #submenu>
      <nol-menu class="submenu">
        @for (row of rows(); track row) {
          <button nol-menu-item class="one" [label]="row"></button>
        }
      </nol-menu>
    </ng-template>
  `
})
class TopRowMenuHostComponent {
  public readonly top = signal(0);
  public readonly height = signal(0);
  public readonly rows = signal<readonly string[]>(["One"]);
  public readonly note: string = "A note of many words. ".repeat(40);
  public readonly beside: OverlaySide = OverlaySide.end;
}

describe("Menus opened in and below the window's top row", () => {
  let fixture: ComponentFixture<TopRowMenuHostComponent>;
  let row: number;
  let edge: number;

  afterEach(() => {
    fixture.destroy();
    AppearanceFixture.reset();
  });

  function boxOf(selector: string): DOMRect {
    return DomFixture.one(document, selector).getBoundingClientRect();
  }

  async function shownAsync(...selectors: readonly string[]): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    await DomChangeFixture.untilAsync(() => expect(selectors.filter(t => document.querySelector(t) === null)).toEqual([]));
    await LayoutSettleFixture.settledAsync("the overlays' places", () => JSON.stringify(selectors.map(t => boxOf(t))),
      () => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
  }

  async function openAsync(panelSize: number, place: () => readonly [number, number]): Promise<void> {
    TestBed.configureTestingModule({ providers: [TooltipFixture.atOnce] });
    AppearanceFixture.apply(undefined, ThemeMode.Light, panelSize);
    row = AppearanceFixture.measureLook("window-row-height");
    edge = row + TestBed.inject(OverlayBoundsService).gap;
    fixture = TestBed.createComponent(TopRowMenuHostComponent);
    const [top, height] = place();
    fixture.componentInstance.top.set(top);
    fixture.componentInstance.height.set(height);
    fixture.detectChanges();
    DomFixture.oneOf(document, ".trigger", HTMLButtonElement).click();
    await shownAsync(".root");
  }

  describe.each([13, 18])("at a text size of %i px", panelSize => {
    it("stands at its trigger in the row, with its first row's submenu level with that row", async () => {
      await openAsync(panelSize, () => [row * 0.15, row * 0.7]);
      const menu = boxOf(".root");
      await userEvent.click(DomFixture.one(document, ".first"));
      await shownAsync(".root", ".submenu");

      expect(menu.top).toBeCloseTo(boxOf(".trigger").bottom, 0);
      expect(menu.top).toBeLessThan(edge - 1);
      expect(boxOf(".one").top).toBeCloseTo(boxOf(".first").top, 0);
    });

    it("lets a tall submenu and a tall tooltip of a menu in the row over the row", async () => {
      await openAsync(panelSize, () => [row * 0.15, row * 0.7]);

      expect(await tallTopsAsync()).toEqual([true, true]);
    });

    it("keeps a tall submenu and a tall tooltip of a menu that starts below the row out of it", async () => {
      await openAsync(panelSize, () => [row, edge - row]);

      expect(boxOf(".root").top).toBeCloseTo(edge, 0);
      expect(await tallTopsAsync()).toEqual([false, false]);
    });
  });

  // Whether each of them reaches above the edge that overlays of the page keep.
  async function tallTopsAsync(): Promise<readonly boolean[]> {
    await userEvent.hover(DomFixture.one(document, ".noted"));
    await shownAsync("nol-tooltip");
    const tooltip = boxOf("nol-tooltip").top;
    fixture.componentInstance.rows.set(Array.from({ length: 80 }, (_, index) => `Row ${index}`));
    await userEvent.click(DomFixture.one(document, ".first"));
    await shownAsync(".submenu");
    return [boxOf(".submenu").top, tooltip].map(t => t < edge - 0.5);
  }
});
