/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IMediaQueries } from "../interfaces/i-media-queries.js";

export class BrowserMediaQueries implements IMediaQueries {
  public match(query: string): MediaQueryList {
    return matchMedia(query);
  }
}
