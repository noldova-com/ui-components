/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IScreenshotOptions } from "./i-screenshot-options.js";
import type { IScreenshotProject } from "./i-screenshot-project.js";
import type { ITakenScreenshot } from "./i-taken-screenshot.js";

// The part of a browser command's context the screenshot command uses: the project whose run prints, and the provider's command that takes it.
export interface IScreenshotCommandContext {
  readonly project: IScreenshotProject;

  triggerCommand(command: string, name: string, options: IScreenshotOptions): Promise<ITakenScreenshot>;
}
