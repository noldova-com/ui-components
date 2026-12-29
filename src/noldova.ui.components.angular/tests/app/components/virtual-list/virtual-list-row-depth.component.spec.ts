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
import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

@Component({
  imports: [MenuComponent, MenuItemComponent, MenuTriggerDirective, VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Messages" [kind]="kind" [source]="source" [position]="position">
      <ng-template [nolVirtualRow]="source" let-item>
        <div class="message">
          <button type="button" class="open" [nolMenuTriggerFor]="actions">{{ item }}</button>
          <span class="raised"></span>
        </div>
      </ng-template>
    </nol-virtual-list>
    <ng-template #actions>
      <nol-menu>
        @for (action of listed; track action) {
          <button nol-menu-item [label]="action"></button>
        }
      </nol-menu>
    </ng-template>
  `,
  styles: `nol-virtual-list { width: 400px; height: 200px; --nol-virtual-list-slot-gap: 0px; }
    .message { position: relative; height: 40px; }
    .raised { position: absolute; z-index: 1000; inset: 40px 0 -40px 100px; }`
})
class RowDepthHostComponent {
  protected readonly kind: VirtualListKind = VirtualListKind.Feed;
  protected readonly source: ArrayVirtualListSource<number> = new ArrayVirtualListSource(Array.from({ length: 60 }, (_, t) => t), t => `${t}`);
  protected readonly position: VirtualListPosition = new VirtualListPosition(20, null, 0);
  protected readonly listed: readonly string[] = ["Copy", "Quote", "Reply", "Fork", "Pin", "Delete"];
}

describe("VirtualListComponent's rows in depth", () => {
  let fixture: ComponentFixture<RowDepthHostComponent>;

  const one = (selector: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), selector);
  const atCenter = (element: Element): readonly Element[] => {
    const box = element.getBoundingClientRect();
    return document.elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  };

  beforeEach(async () => {
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(RowDepthHostComponent);
    fixture.autoDetectChanges();
    await LayoutSettleFixture.settledAsync("The list's rows", () => `${one(".nol-virtual-list-viewport").scrollTop} ${one(".nol-virtual-list-jump-shown").getBoundingClientRect().top}`, async () => {
      await RenderedFrameFixture.nextAsync();
      await fixture.whenStable();
    });
  });

  afterEach(() => AppearanceFixture.reset());

  it("shows a part a row raises above the next row, and keeps it under Jump to latest, however high it is raised", () => {
    const next = one("[data-nol-row='21'] .message");
    const jump = one(".nol-virtual-list-jump-shown");
    const under = atCenter(jump);

    expect(atCenter(next)[0]).toBe(one("[data-nol-row='20'] .raised"));
    expect(under.some(t => t.classList.contains("raised"))).toBe(true);
    expect(jump.contains(under[0] ?? null)).toBe(true);
  });

  it("shows the menu of a row whole, past the list's edge and over its own button", async () => {
    await userEvent.click(one("[data-nol-row='22'] .open"));
    await fixture.whenStable();
    const menu = DomFixture.one(document, "nol-menu");
    const items = DomFixture.all(menu, "[role=menuitem]");

    expect(menu.getBoundingClientRect().bottom).toBeGreaterThan(one("nol-virtual-list").getBoundingClientRect().bottom);
    expect(items.map(t => t.contains(atCenter(t)[0] ?? null))).toEqual([true, true, true, true, true, true]);
  });
});
