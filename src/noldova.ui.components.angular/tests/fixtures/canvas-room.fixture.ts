/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { expect } from "vitest";

import { CanvasControlsPlacement } from "../../src/app/enums/canvas-controls-placement";
import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { DomFixture } from "./dom.fixture";

// Shrinks a canvas to where its map has no room: the narrowest width its controls allow in a placement, at its 12rem minimum height.
export class CanvasRoomFixture {
  private readonly canvas: HTMLElement;
  private readonly resizeAsync: (width: number, height: number) => Promise<void>;

  public constructor(canvas: HTMLElement, resizeAsync: (width: number, height: number) => Promise<void>) {
    this.canvas = canvas;
    this.resizeAsync = resizeAsync;
  }

  public async shrinkAsync(placement: CanvasControlsPlacement): Promise<void> {
    const border = AppearanceFixture.measureLook("border-width");
    const widest = Math.max(...DomFixture.all(DomFixture.one(this.canvas, ".nol-canvas-bar"), "button, .nol-canvas-zoom").map(t => t.getBoundingClientRect().width));
    const inset = AppearanceFixture.measureLook(placement === CanvasControlsPlacement.Floating ? "space-3" : "space-2") + border;
    await this.resizeAsync(widest + 2 * (AppearanceFixture.measureLook("space-1") + border) + 2 * inset, AppearanceFixture.toPixels(12));
    expect(getComputedStyle(DomFixture.one(this.canvas, "nol-canvas-map")).visibility).toBe("hidden");
  }

  // The top of the canvas's map, from the canvas's padding edge.
  public mapTop(): number {
    return DomFixture.one(this.canvas, "nol-canvas-map").getBoundingClientRect().top - this.canvas.getBoundingClientRect().top - this.canvas.clientTop;
  }
}
