/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";

import { AddressBarLeadDirective } from "../../../../src/app/components/address-bar/address-bar-lead.directive";
import { AddressBarComponent } from "../../../../src/app/components/address-bar/address-bar.component";
import { IconButtonComponent } from "../../../../src/app/components/icon-button/icon-button.component";
import { AddressSegment } from "../../../../src/app/models/address-segment";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  selector: "test-address-bar-lead-host",
  imports: [AddressBarComponent, AddressBarLeadDirective, IconButtonComponent],
  template: `
    <nol-address-bar class="led" [style.width]="width()" label="Location" [segments]="segments" [path]="path" [childrenOf]="childrenOf">
      <button type="button" nol-icon-button nolAddressBarLead class="places" icon="hard_drive" label="Drives and places"></button>
    </nol-address-bar>
    <nol-address-bar class="bare" label="Location" [segments]="segments" [path]="path" [childrenOf]="childrenOf" />
  `
})
class AddressBarLeadHostComponent {
  public readonly width: WritableSignal<string> = signal("40rem");
  public readonly segments: readonly AddressSegment[] = [
    new AddressSegment("D:", "D:\\", "hard_drive"), new AddressSegment("Projects", "D:\\Projects"), new AddressSegment("noldova", "D:\\Projects\\noldova"),
    new AddressSegment("ui-components", "D:\\Projects\\noldova\\ui-components"), new AddressSegment("src", "D:\\Projects\\noldova\\ui-components\\src")
  ];
  public readonly path: string = "D:\\Projects\\noldova\\ui-components\\src";
  public readonly childrenOf = (): Promise<readonly AddressSegment[]> => Promise.resolve([]);
}

describe("AddressBarLeadDirective", () => {
  let fixture: ComponentFixture<AddressBarLeadHostComponent>;

  beforeEach(async () => {
    fixture = TestBed.createComponent(AddressBarLeadHostComponent);
    await settleAsync();
  });

  async function settleAsync(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function led(): HTMLElement {
    return DomFixture.one(DomFixture.host(fixture), ".led");
  }

  function rem(): number {
    return Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  }

  it("places the content it marks at the field's start, inside its inset and before the segments, and keeps it there while the path is typed", async () => {
    const field = DomFixture.one(led(), ".nol-address-bar-field").getBoundingClientRect();
    const places = DomFixture.one(led(), ".places");
    const before = places.getBoundingClientRect();
    const first = DomFixture.one(led(), ".nol-address-bar-segment").getBoundingClientRect();
    const frame = DomFixture.one(led(), ".nol-address-bar-field");
    const inset = frame.clientLeft + Number.parseFloat(getComputedStyle(frame).paddingInlineStart);

    fixture.debugElement.query(By.directive(AddressBarComponent)).injector.get(AddressBarComponent).edit();
    await settleAsync();
    const input = DomFixture.one(led(), ".nol-address-bar-input").getBoundingClientRect();

    expect(places.parentElement?.className).toBe("nol-address-bar-lead");
    expect((before.left - field.left) / rem()).toBeCloseTo(inset / rem(), 2);
    expect(before.right).toBeLessThanOrEqual(first.left);
    expect(DomFixture.one(led(), ".places")).toBe(places);
    expect(places.getBoundingClientRect().left).toBeCloseTo(before.left, 0);
    expect(places.getBoundingClientRect().right).toBeLessThanOrEqual(input.left);
  });

  it("takes no room in a bar with no content marked", () => {
    const bare = DomFixture.one(DomFixture.host(fixture), ".bare");

    expect(DomFixture.one(bare, ".nol-address-bar-lead").getBoundingClientRect().width).toBe(0);
  });

  it("counts its width when it folds the segments, so the last one ends before the history button at every width", async () => {
    const ends = (): number => {
      const crumbs = DomFixture.all(led(), ".nol-address-bar-crumbs > button");
      return DomFixture.one(led(), ".nol-address-bar-history").getBoundingClientRect().left + 1 - DomFixture.at(crumbs, crumbs.length - 1).getBoundingClientRect().right;
    };
    const room: number[] = [];

    for (let width = 14; width <= 34; width += 2) {
      fixture.componentInstance.width.set(`${String(width)}rem`);
      await settleAsync();
      await DomChangeFixture.untilAsync(() => expect(ends()).toBeGreaterThanOrEqual(0));
      room.push(ends());
    }

    expect(room.every(t => t >= 0)).toBe(true);
  });
});
