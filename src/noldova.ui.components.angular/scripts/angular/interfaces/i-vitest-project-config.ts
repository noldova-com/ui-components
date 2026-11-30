/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// The part of a Vitest project's configuration the stuck test reporter reads: its root and its test and hook limits.
export interface IVitestProjectConfig {
  readonly root: string;
  readonly testTimeout: number;
  readonly hookTimeout: number;
}
