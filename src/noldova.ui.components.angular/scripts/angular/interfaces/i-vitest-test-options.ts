/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// The part of a Vitest test's options the stuck test reporter reads: whether it runs, and its own time limit.
export interface IVitestTestOptions {
  readonly mode: string;
  readonly timeout?: number | undefined;
}
