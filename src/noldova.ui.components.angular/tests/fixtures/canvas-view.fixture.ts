/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { expect } from "vitest";

import { CanvasCollapse } from "./canvas-collapse.fixture";
import { DomChangeFixture } from "./dom-change.fixture";
import { DomFixture } from "./dom.fixture";
import { RenderedFrameFixture } from "./rendered-frame.fixture";

export class CanvasViewFixture {
  public static transformOf(canvas: HTMLElement): string {
    return DomFixture.one(canvas, ".nol-canvas-plane").style.transform;
  }

  public static overlaps(a: DOMRectReadOnly, b: DOMRectReadOnly): boolean {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }

  public static async collapseAsync<T>(canvas: HTMLElement, width: number, height: number, view: () => T, reopenAsync: () => Promise<void>): Promise<CanvasCollapse<T>> {
    canvas.style.minHeight = "0px";
    canvas.style.width = `${String(width)}px`;
    canvas.style.height = `${String(height)}px`;
    await DomChangeFixture.untilAsync(() => expect(canvas.clientWidth * canvas.clientHeight).toBe(0));
    await RenderedFrameFixture.nextAsync();
    await RenderedFrameFixture.nextAsync();
    const collapsed = view();
    canvas.style.removeProperty("min-height");
    await reopenAsync();
    return new CanvasCollapse(collapsed, view());
  }
}
