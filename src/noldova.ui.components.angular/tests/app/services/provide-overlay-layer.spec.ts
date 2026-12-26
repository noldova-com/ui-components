/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { InjectionToken, inject } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import type { IOverlayLayer } from "../../../src/app/interfaces/i-overlay-layer";
import { OverlayLayerTokens } from "../../../src/app/models/overlay-layer-tokens";
import { provideOverlayLayer } from "../../../src/app/services/provide-overlay-layer";
import { FrameOverlayLayerFixture } from "../../fixtures/frame-overlay-layer.fixture";

describe("provideOverlayLayer", () => {
  it("gives the kit the app's layer, which it asks for once, in an injection context", () => {
    const token = new InjectionToken<IOverlayLayer>("test-layer");
    const layer = new FrameOverlayLayerFixture();
    const made = vi.fn(() => inject(token));
    TestBed.configureTestingModule({ providers: [{ provide: token, useValue: layer }, provideOverlayLayer(made)] });
    const before = made.mock.calls.length;
    const layers = [TestBed.inject(OverlayLayerTokens.layers)?.layer, TestBed.inject(OverlayLayerTokens.layers)?.layer];

    expect([before, made.mock.calls.length, ...layers]).toEqual([0, 1, layer, layer]);
  });
});
