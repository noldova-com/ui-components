/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// The part of Vitest's resolved configuration the stuck test reporter and its plugin use: the root, and the reporters, which Vitest makes once
// its plugins are configured.
export interface IVitestConfig {
  readonly root: string;
  readonly reporters: unknown[];
}
