/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IVitestInstance } from "./i-vitest-instance.ts";

// The part of the context Vitest gives a plugin's configureVitest hook that the stuck test plugin uses.
export interface IVitestConfigureContext {
  readonly vitest: IVitestInstance;
}
