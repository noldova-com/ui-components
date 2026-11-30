/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { InjectionToken } from "@angular/core";

import "@noldova/context.core";

import type { IHighlightScope } from "../interfaces/i-highlight-scope.js";
import { HighlightTokensResources } from "./highlight-tokens.resources.js";

export class HighlightTokens {
  public static readonly available: InjectionToken<boolean> =
    new InjectionToken<boolean>(HighlightTokensResources.highlightAvailableToken, { providedIn: "root", factory: () => HighlightTokens.isAvailableIn(globalThis) });

  public static isAvailableIn(scope: IHighlightScope): boolean {
    return Object.isFunction(scope.Highlight) && !Object.isNullOrUndefined(scope.CSS?.highlights);
  }
}
