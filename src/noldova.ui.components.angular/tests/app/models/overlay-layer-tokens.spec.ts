/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TestBed } from "@angular/core/testing";

import { OverlayLayerTokens } from "../../../src/app/models/overlay-layer-tokens";

describe("OverlayLayerTokens", () => {
  it("has no layer until an app provides one", () => {
    expect(TestBed.inject(OverlayLayerTokens.layers)).toBeNull();
  });
});
