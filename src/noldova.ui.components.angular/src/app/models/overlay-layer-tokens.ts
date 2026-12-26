/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { InjectionToken } from "@angular/core";

import type { IOverlayLayer } from "../interfaces/i-overlay-layer.js";
import { OverlayLayerTokensResources } from "./overlay-layer-tokens.resources.js";

export class OverlayLayerTokens {
  public static readonly layer: InjectionToken<IOverlayLayer | null> =
    new InjectionToken<IOverlayLayer | null>(OverlayLayerTokensResources.overlayLayerToken, { providedIn: "root", factory: () => null });
}
