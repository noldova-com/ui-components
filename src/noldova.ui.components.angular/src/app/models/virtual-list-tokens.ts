/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { InjectionToken } from "@angular/core";

import type { DrawnMeasures } from "./drawn-measures.js";
import { VirtualListTokensResources } from "./virtual-list-tokens.resources.js";
import type { VirtualRowEnd } from "./virtual-row-end.js";

export class VirtualListTokens {
  public static readonly drawnMeasures: InjectionToken<DrawnMeasures> = new InjectionToken<DrawnMeasures>(VirtualListTokensResources.drawnMeasuresToken);
  public static readonly rowEnd: InjectionToken<VirtualRowEnd> = new InjectionToken<VirtualRowEnd>(VirtualListTokensResources.rowEndToken);
}
