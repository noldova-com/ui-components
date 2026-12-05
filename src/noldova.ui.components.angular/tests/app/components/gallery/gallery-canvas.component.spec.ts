/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { GalleryCanvasComponent } from "../../../../src/app/components/gallery/gallery-canvas.component";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { GalleryFixture } from "../../../fixtures/gallery.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";

describe("GalleryCanvasComponent", () => {
  afterEach(() => {
    AppearanceFixture.reset();
  });

  it("narrows a fitted canvas with floating controls from its button, fitting its teams again clear of its toolbar and of its map where the map has room, and widens it back", async () => {
    const fixture = await GalleryFixture.showSectionAsync(GalleryCanvasComponent);
    const canvas = DomFixture.one(DomFixture.host(fixture), ".nol-gallery-canvas-narrowing nol-canvas");
    const toggle = DomFixture.one(DomFixture.host(fixture), ".nol-gallery-canvas-narrow-toggle");
    const plane = (): string => DomFixture.one(canvas, ".nol-canvas-plane").style.transform;
    const overlaps = (a: DOMRect, b: DOMRect): boolean => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    await DomChangeFixture.untilAsync(() => expect(DomFixture.allOf(canvas, "nol-canvas-map .nol-canvas-map-box", SVGRectElement).length).toBeGreaterThan(0));
    await RenderedFrameFixture.nextAsync();
    const wide = [canvas.getBoundingClientRect().width, plane(), toggle.textContent.trim()];

    toggle.click();
    fixture.detectChanges();
    await DomChangeFixture.untilAsync(() => expect(plane()).not.toBe(wide[1]));
    await RenderedFrameFixture.nextAsync();
    const frame = canvas.getBoundingClientRect();
    const controls = [DomFixture.one(canvas, ".nol-canvas-bar"), DomFixture.one(canvas, "nol-canvas-map")]
      .filter(t => getComputedStyle(t).visibility === "visible").map(t => t.getBoundingClientRect());
    const covered = DomFixture.all(canvas, ".nol-gallery-canvas-card").map(t => t.getBoundingClientRect())
      .filter(t => t.left < frame.left - 1 || t.right > frame.right + 1 || controls.some(u => overlaps(t, u)));
    const narrow = toggle.textContent.trim();
    toggle.click();
    fixture.detectChanges();
    await RenderedFrameFixture.nextAsync();

    AppearanceFixture.expectPixels(frame.width, 13 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize));
    expect([wide[2], narrow, toggle.textContent.trim(), covered, canvas.getBoundingClientRect().width]).toEqual(["Narrow", "Widen", "Narrow", [], wide[0]]);
  });
});
