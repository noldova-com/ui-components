/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal, type WritableSignal } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { SiteDocsScrollContainDirective } from "../../../../src/app/components/site-docs/site-docs-scroll-contain.directive";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { SiteDocsFixture } from "../../../fixtures/site-docs.fixture";

@Component({
  selector: "test-site-docs-scroll-contain",
  imports: [SiteDocsScrollContainDirective],
  template: `<div nolSiteDocsScrollContain class="box" style="max-block-size: 5rem; overflow-y: auto"><div [style.block-size.rem]="contentRem()"></div></div>`
})
class SiteDocsScrollContainHostComponent {
  public readonly contentRem: WritableSignal<number> = signal(2);
}

describe("SiteDocsScrollContainDirective", () => {
  it("contains the box's overscroll only while its content overflows it, so the page scrolls over a box with nothing to scroll", async () => {
    const fixture = TestBed.createComponent(SiteDocsScrollContainHostComponent);
    await fixture.whenStable();
    const box = DomFixture.one(DomFixture.host(fixture), ".box");
    const behaviour = (): string => getComputedStyle(box).overscrollBehaviorY;

    await SiteDocsFixture.untilAsync(() => expect(behaviour()).toBe("auto"));
    fixture.componentInstance.contentRem.set(8);
    await fixture.whenStable();
    await SiteDocsFixture.untilAsync(() => expect(behaviour()).toBe("contain"));
    fixture.componentInstance.contentRem.set(3);
    await fixture.whenStable();
    await SiteDocsFixture.untilAsync(() => expect(behaviour()).toBe("auto"));
  });
});
