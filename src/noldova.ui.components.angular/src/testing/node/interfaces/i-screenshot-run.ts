/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IScreenshotLogger } from "./i-screenshot-logger.js";

// The part of a Vitest run the screenshot command uses: its logger.
export interface IScreenshotRun {
  readonly logger: IScreenshotLogger;
}
