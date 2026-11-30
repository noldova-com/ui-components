/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IVitestCommandContext } from "./i-vitest-command-context.ts";

// The part of a Vitest project's browser the stuck test reporter wraps: what runs each command a page sends.
export interface IVitestBrowser {
  triggerCommand: (name: string, context: IVitestCommandContext, ...payload: unknown[]) => unknown;
}
