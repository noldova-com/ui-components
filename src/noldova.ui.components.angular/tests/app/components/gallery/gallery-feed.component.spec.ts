/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { onTestFinished } from "vitest";

import { GalleryFeedComponent } from "../../../../src/app/components/gallery/gallery-feed.component";
import { GalleryMessageComponent } from "../../../../src/app/components/gallery/gallery-message.component";
import { GalleryResources } from "../../../../src/app/components/gallery/gallery-resources";
import { GallerySpecimenComponent } from "../../../../src/app/components/gallery/gallery-specimen.component";
import { GalleryVirtualFeedComponent } from "../../../../src/app/components/gallery/gallery-virtual-feed.component";
import { GallerySize } from "../../../../src/app/enums/gallery-size";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { Resources } from "../../../../src/resources";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../../fixtures/layout-settle.fixture";

// Stand-ins for the feed's two sections that render many messages, whose own specs check them, so this spec renders only the feed's order and
// edges: the messages' section as an empty block, and the virtual feed's as its specimen alone.
@Component({ selector: "nol-gallery-message", template: "", styles: ":host { display: block; }" })
class GalleryMessageStandIn {
}

@Component({
  selector: "nol-gallery-virtual-feed",
  imports: [GallerySpecimenComponent],
  template: "<nol-gallery-specimen [name]=\"name\" [size]=\"size\" noHover />",
  styles: ":host { display: block; }"
})
class GalleryVirtualFeedStandIn {
  protected readonly name: string = GalleryResources.text.virtualFeed;
  protected readonly size: GallerySize = GallerySize.Wide;
}

describe("GalleryFeedComponent", () => {
  let fixture: ComponentFixture<GalleryFeedComponent>;

  // A pass is Angular's pending work and a task, without a frame: it can end before the messages' tools are measured after a frame, which changes no edge, state or text this spec reads.
  async function settleAsync(): Promise<void> {
    await LayoutSettleFixture.settledAsync("the feed's parts and height", () => {
      const host = DomFixture.host(fixture);
      return JSON.stringify([host.querySelectorAll("*").length, host.getBoundingClientRect().height]);
    }, async () => {
      await fixture.whenStable();
      await new Promise<void>(t => setTimeout(t));
    });
    await fixture.whenStable();
  }

  async function renderAsync(): Promise<void> {
    const start = performance.now();
    AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light);
    fixture = TestBed.createComponent(GalleryFeedComponent);
    const created = performance.now();
    await settleAsync();
    console.log(`PROBE render create ${Math.round(created - start)} settle ${Math.round(performance.now() - created)} ms`);
  }

  beforeAll(async () => {
    const start = performance.now();
    AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Light);
    TestBed.configureTestingModule({ providers: [provideMarkdown()] }).overrideComponent(GalleryFeedComponent, {
      remove: { imports: [GalleryMessageComponent, GalleryVirtualFeedComponent] },
      add: { imports: [GalleryMessageStandIn, GalleryVirtualFeedStandIn] }
    });
    const warm = TestBed.createComponent(GalleryFeedComponent);
    await warm.whenStable();
    await new Promise<void>(t => setTimeout(t));
    warm.destroy();
    TestBed.resetTestingModule();
    AppearanceFixture.reset();
    console.log(`PROBE feed warm ${Math.round(performance.now() - start)} ms`);
  });

  const element = (): HTMLElement => DomFixture.host(fixture);

  beforeEach(() => console.log(`PROBE beforeEach at ${Math.round(performance.now())}`));

  beforeEach(() => TestBed.configureTestingModule({ providers: [provideMarkdown()] }).overrideComponent(GalleryFeedComponent, {
    remove: { imports: [GalleryMessageComponent, GalleryVirtualFeedComponent] },
    add: { imports: [GalleryMessageStandIn, GalleryVirtualFeedStandIn] }
  }));

  afterEach(() => {
    AppearanceFixture.reset();
    console.log(`PROBE afterEach at ${Math.round(performance.now())}`);
  });

  afterAll(() => {
    console.log(`PROBE afterAll at ${Math.round(performance.now())}`);
  });

  it("shows the messages, the reference chips, the work item states and the virtual feed in turn, each in its own section component, the virtual feed's right under the states and as wide as the chips' specimen, and marks the chips' Focus cell's chip, drawn before any parser loads, keeping the gallery in place when it is clicked", async () => {
    console.log(`PROBE test start at ${Math.round(performance.now())}`);
    onTestFinished(() => console.log(`PROBE finished at ${Math.round(performance.now())}`));
    await renderAsync();
    console.log(`PROBE rendered at ${Math.round(performance.now())}`);
    const parts = [...element().children].map(t => t.tagName.toLowerCase());
    const chips = DomFixture.one(element(), ":scope > nol-gallery-link-reference-chip > nol-gallery-specimen").getBoundingClientRect();
    const states = DomFixture.one(element(), ":scope > nol-gallery-link-reference-work-item-state > nol-gallery-specimen").getBoundingClientRect();
    const host = DomFixture.one(element(), ":scope > nol-gallery-virtual-feed");
    const box = host.getBoundingClientRect();
    const focusCell = DomFixture.one(element(), `.nol-gallery-specimen[aria-label="${GalleryResources.text.referenceChips}"] nol-gallery-cell[aria-label="${GalleryResources.text.focus}"]`);
    const chip = DomFixture.one(focusCell, "a.nol-link-reference-chip");
    const click = new MouseEvent("click", { bubbles: true, cancelable: true });
    chip.dispatchEvent(click);

    expect([parts, host.children.length])
      .toEqual([["nol-gallery-message", "nol-gallery-link-reference-chip", "nol-gallery-link-reference-work-item-state", "nol-gallery-virtual-feed"], 1]);
    expect([states.top - chips.bottom, box.top - states.bottom, box.left - chips.left, box.right - chips.right]).toEqual([0, 0, 0, 0]);
    expect([chip.getAttribute("data-nol-state"), chip.textContent?.trim(), click.defaultPrevented])
      .toEqual(["Focus", `example/app#12${Resources.linkReferenceSeparator}Keep a reply's links readable while it streams`, true]);
  });
});
