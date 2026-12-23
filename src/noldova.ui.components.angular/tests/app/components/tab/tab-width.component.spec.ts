/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { TabComponent } from "../../../../src/app/components/tab/tab.component";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [TabComponent],
  template: `
    <div role="tablist" style="display: flex; width: 60rem">
      <nol-tab [label]="label()" icon="description" [closeShown]="true" [style.flex]="'none'" [style.width]="width()" />
    </div>
  `
})
class SizedTabHostComponent {
  public readonly label: WritableSignal<string> = signal("Readme");
  public readonly width: WritableSignal<string | null> = signal(null);
}

describe("TabComponent, its width", () => {
  let fixture: ComponentFixture<SizedTabHostComponent>;

  beforeEach(() => {
    AppearanceFixture.apply();
    fixture = TestBed.createComponent(SizedTabHostComponent);
  });

  afterEach(() => {
    AppearanceFixture.reset();
  });

  function find(selector: string): HTMLElement {
    return DomFixture.one(DomFixture.host(fixture), selector);
  }

  function box(selector: string): DOMRect {
    return find(selector).getBoundingClientRect();
  }

  async function renderAsync(label: string, width: string | null): Promise<void> {
    fixture.componentInstance.label.set(label);
    fixture.componentInstance.width.set(width);
    await fixture.whenStable();
  }

  function pillEnd(): number {
    return box(".nol-tab-pill").right - box(".nol-tab-action").right;
  }

  it("fills a width its app gives it, with the text at its start and the close button at its end", async () => {
    await renderAsync("Readme", null);
    const [tab, pill, text, action] = [box("nol-tab"), box(".nol-tab-pill"), box(".nol-tab-label"), box(".nol-tab-action")];
    const end = pillEnd();
    const spare = AppearanceFixture.toPixels(16) - tab.width;
    await renderAsync("Readme", "16rem");

    expect(spare).toBeGreaterThan(50);
    expect(box("nol-tab").width).toBeCloseTo(AppearanceFixture.toPixels(16), 0);
    expect(box(".nol-tab-pill").width).toBeCloseTo(pill.width + spare, 0);
    expect(box(".nol-tab-label").left).toBeCloseTo(text.left, 0);
    expect(box(".nol-tab-action").left).toBeCloseTo(action.left + spare, 0);
    expect(pillEnd()).toBeCloseTo(end, 0);
  });

  it("cuts a title too long for that width before the close button", async () => {
    await renderAsync("A title far too long for the width its app gives the tab it stands in", "8rem");

    expect(find(".nol-tab-label").scrollWidth).toBeGreaterThan(find(".nol-tab-label").clientWidth);
    expect(box(".nol-tab-label").right).toBeLessThanOrEqual(box(".nol-tab-action").left);
    expect(box(".nol-tab-action").right).toBeLessThanOrEqual(box(".nol-tab-pill").right);
  });
});
