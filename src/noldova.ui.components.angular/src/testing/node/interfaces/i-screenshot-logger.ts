/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// The part of a Vitest run's logger the screenshot command prints through.
export interface IScreenshotLogger {
  log(message: string): void;
}
