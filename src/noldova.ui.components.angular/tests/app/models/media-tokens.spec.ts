/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TestBed } from "@angular/core/testing";

import { MediaTokens } from "../../../src/app/models/media-tokens";
import { BrowserMediaQueries } from "../../../src/app/services/browser-media-queries";

describe("MediaTokens", () => {
  it("reads the browser's own media queries unless another source is provided", () => {
    expect(TestBed.inject(MediaTokens.queries)).toBeInstanceOf(BrowserMediaQueries);
  });
});
