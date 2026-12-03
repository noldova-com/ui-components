/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { userEvent } from "vitest/browser";

import { GallerySliderComponent } from "../../../../src/app/components/gallery/gallery-slider.component";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { GalleryFixture } from "../../../fixtures/gallery.fixture";
import { SliderFixture } from "../../../fixtures/slider.fixture";

describe("GallerySliderComponent", () => {
  afterEach(() => {
    AppearanceFixture.reset();
  });

  it("shows a bound slider at 80% that follows a key, a hovered one, a pressed one, a disabled one and a focused one", async () => {
    const fixture = await GalleryFixture.showSectionAsync(GallerySliderComponent);
    const thumbs = DomFixture.all(DomFixture.host(fixture), "nol-slider [role=slider]");
    const before = SliderFixture.valueTexts(thumbs);

    DomFixture.at(thumbs, 0).focus();
    await userEvent.keyboard("{ArrowRight}");
    fixture.detectChanges();

    expect([thumbs.length, before, SliderFixture.valueTexts(thumbs), thumbs.map(t => t.getAttribute("aria-disabled")), thumbs.map(t => t.getAttribute("data-nol-state"))])
      .toEqual([5, ["80%", "80%", "80%", "80%", "80%"], ["85%", "80%", "80%", "80%", "80%"], [null, null, null, "true", null], [null, "Hover", "Pressed", null, "Focus"]]);
  });
});
