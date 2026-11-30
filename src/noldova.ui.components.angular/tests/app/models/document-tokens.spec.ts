/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { DocumentTokens } from "../../../src/app/models/document-tokens";
import { BrowserCanvasContexts } from "../../../src/app/services/browser-canvas-contexts";
import { BrowserImageLoads } from "../../../src/app/services/browser-image-loads";

describe("DocumentTokens", () => {
  it("runs edit commands and reads the window's focus through the page's own document unless another source is provided", () => {
    const document = TestBed.inject(DOCUMENT);

    expect([TestBed.inject(DocumentTokens.editCommands) === document, TestBed.inject(DocumentTokens.windowFocus) === document]).toEqual([true, true]);
  });

  it("makes the browser's own canvases and reads its own images unless other sources are provided", () => {
    expect([TestBed.inject(DocumentTokens.canvasContexts), TestBed.inject(DocumentTokens.imageLoads)])
      .toEqual([expect.any(BrowserCanvasContexts), expect.any(BrowserImageLoads)]);
  });
});
