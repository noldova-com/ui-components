/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IScreenshotRun } from "./i-screenshot-run.js";

// The part of a Vitest project the screenshot command uses: the run that prints.
export interface IScreenshotProject {
  readonly vitest: IScreenshotRun;
}
