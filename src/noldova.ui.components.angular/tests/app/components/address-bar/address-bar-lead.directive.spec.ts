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
import { userEvent } from "vitest/browser";

import { AddressBarLeadDirective } from "../../../../src/app/components/address-bar/address-bar-lead.directive";
import { AddressBarComponent } from "../../../../src/app/components/address-bar/address-bar.component";
import { IconButtonComponent } from "../../../../src/app/components/icon-button/icon-button.component";
import { AddressSegment } from "../../../../src/app/models/address-segment";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  selector: "test-address-bar-lead-host",
  imports: [AddressBarComponent, AddressBarLeadDirective, IconButtonComponent],
  template: `
    <nol-address-bar class="led" [style.width]="width()" label="Location" [segments]="segments" [path]="path" [childrenOf]="childrenOf"
      (editingEnded)="ended.push($event)">
      <button type="button" nol-icon-button nolAddressBarLead class="places" icon="hard_drive" label="Drives and places" [style.width]="leadWidth()"></button>
    </nol-address-bar>
    <nol-address-bar class="bare" label="Location" [segments]="segments" [path]="path" [childrenOf]="childrenOf" />
  `
})
class AddressBarLeadHostComponent {
  public readonly width: WritableSignal<string> = signal("40rem");
  public readonly leadWidth: WritableSignal<string | null> = signal(null);
  public readonly ended: boolean[] = [];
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
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(AddressBarLeadHostComponent);
    await settleAsync();
  });

  afterEach(() => {
    fixture.destroy();
    AppearanceFixture.reset();
  });

  async function settleAsync(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function led(): HTMLElement {
    return DomFixture.one(DomFixture.host(fixture), ".led");
  }

  function bar(): AddressBarComponent {
    return fixture.debugElement.query(By.directive(AddressBarComponent)).injector.get(AddressBarComponent);
  }

  function lastEnd(): number {
    const crumbs = DomFixture.all(led(), ".nol-address-bar-crumbs > button");
    return DomFixture.one(led(), ".nol-address-bar-history").getBoundingClientRect().left + 1 - DomFixture.at(crumbs, crumbs.length - 1).getBoundingClientRect().right;
  }

  function shownSegments(): number {
    return DomFixture.all(DomFixture.one(led(), ".nol-address-bar-crumbs"), ".nol-address-bar-segment").length;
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

    bar().edit();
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

  it("counts its width when it folds the segments, so the last one ends before the history button at every width as the bar narrows", async () => {
    const shown: number[] = [];

    for (let width = 34; width >= 14; width -= 2) {
      fixture.componentInstance.width.set(`${String(width)}rem`);
      await settleAsync();
      await DomChangeFixture.untilAsync(() => expect(lastEnd()).toBeGreaterThanOrEqual(0));
      shown.push(shownSegments());
    }

    expect(shown).toEqual(shown.toSorted((a, b) => b - a));
    expect(DomFixture.at(shown, shown.length - 1)).toBeLessThan(DomFixture.at(shown, 0));
  });

  async function resizedAsync(element: Element): Promise<void> {
    await new Promise<void>(resolve => {
      const observer = new ResizeObserver(() => {
        observer.disconnect();
        resolve();
      });
      observer.observe(element);
    });
  }

  it("folds the segments again when its content grows after the bar has shown", async () => {
    fixture.componentInstance.width.set("30rem");
    await settleAsync();
    await resizedAsync(DomFixture.one(led(), ".nol-address-bar-field"));
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(lastEnd()).toBeGreaterThanOrEqual(0));
    const before = shownSegments();

    fixture.componentInstance.leadWidth.set("18rem");
    await settleAsync();
    await DomChangeFixture.untilAsync(() => expect(lastEnd()).toBeGreaterThanOrEqual(0));

    expect(DomFixture.one(led(), ".places").getBoundingClientRect().width / rem()).toBeCloseTo(18, 1);
    expect(shownSegments()).toBeLessThan(before);
  });

  it("ends the edit, as cancelled, when the focus moves from the typed path to the content it marks", async () => {
    bar().edit();
    await settleAsync();
    await userEvent.type(DomFixture.one(led(), ".nol-address-bar-input"), "docs");

    await userEvent.click(DomFixture.one(led(), ".places"));
    await settleAsync();

    expect(fixture.componentInstance.ended).toEqual([true]);
    expect(led().querySelector(".nol-address-bar-input")).toBeNull();
    expect(document.activeElement).toBe(DomFixture.one(led(), ".places"));
  });
});
