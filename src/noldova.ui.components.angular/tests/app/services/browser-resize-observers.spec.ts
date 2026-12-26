/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { BrowserResizeObservers } from "../../../src/app/services/browser-resize-observers";
import { FrameOverlayLayerFixture } from "../../fixtures/frame-overlay-layer.fixture";

describe("BrowserResizeObservers", () => {
  it("starts a browser resize observer that reports the size of what it observes", async () => {
    const box = document.body.appendChild(document.createElement("div"));
    box.style.cssText = "width: 40px; height: 30px";
    try {
      const sizes = await new Promise<readonly number[]>(resolve => {
        const observer = new BrowserResizeObservers().create(entries => {
          observer.disconnect();
          resolve(entries.map(t => t.contentRect.width));
        });
        observer.observe(box);
      });

      expect(sizes).toEqual([40]);
    }
    finally {
      box.remove();
    }
  });

  it("starts an observer of the window the element is in", () => {
    const layer = new FrameOverlayLayerFixture();
    const observers = new BrowserResizeObservers();
    const callback = (): void => undefined;
    const elements = [layer.document.body, document.body, new Document().createElement("div")];
    const windows = elements.map(t => observers.create(callback, t) instanceof ResizeObserver);

    expect(windows).toEqual([false, true, true]);
  });
});
