/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT, type EnvironmentProviders, inject, makeEnvironmentProviders } from "@angular/core";

import type { IOverlayLayer } from "../interfaces/i-overlay-layer.js";
import { ClockTokens } from "../models/clock-tokens.js";
import { OverlayLayerTokens } from "../models/overlay-layer-tokens.js";
import { LayerMoves } from "./layer-moves.js";
import { OverlayLayers } from "./overlay-layers.js";

export function provideOverlayLayer(layer: () => IOverlayLayer): EnvironmentProviders {
  return makeEnvironmentProviders([{
    provide: OverlayLayerTokens.layers,
    useFactory: () => new OverlayLayers(layer(), inject(DOCUMENT), inject(ClockTokens.timeSource), inject(LayerMoves))
  }]);
}
