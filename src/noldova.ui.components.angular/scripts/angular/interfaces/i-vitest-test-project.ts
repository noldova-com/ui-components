/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IVitestBrowser } from "./i-vitest-browser.ts";
import type { IVitestProjectConfig } from "./i-vitest-project-config.ts";

// The part of a Vitest project the stuck test reporter reads: its configuration and, in browser mode, its browser.
export interface IVitestTestProject {
  readonly config: IVitestProjectConfig;
  readonly browser?: IVitestBrowser | undefined;
}
