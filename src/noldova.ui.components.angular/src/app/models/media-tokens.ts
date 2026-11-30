/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { InjectionToken } from "@angular/core";

import type { IMediaQueries } from "../interfaces/i-media-queries.js";
import { BrowserMediaQueries } from "../services/browser-media-queries.js";
import { MediaTokensResources } from "./media-tokens.resources.js";

export class MediaTokens {
  public static readonly queries: InjectionToken<IMediaQueries> =
    new InjectionToken<IMediaQueries>(MediaTokensResources.mediaQueriesToken, { providedIn: "root", factory: () => new BrowserMediaQueries() });
}
