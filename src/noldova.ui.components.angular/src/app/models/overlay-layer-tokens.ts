/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { InjectionToken } from "@angular/core";

import type { OverlayLayers } from "../services/overlay-layers.js";
import { OverlayLayerTokensResources } from "./overlay-layer-tokens.resources.js";

// Null unless the app provides a layer with provideOverlayLayer, which alone brings the layer's code into its bundle. Only LayerMoves is there without
// a layer too, since avatars and menus listen to it.
export class OverlayLayerTokens {
  public static readonly layers: InjectionToken<OverlayLayers | null> =
    new InjectionToken<OverlayLayers | null>(OverlayLayerTokensResources.overlayLayersToken, { providedIn: "root", factory: () => null });
}
