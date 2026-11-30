/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export interface IIdleCallbacks {
  readonly requestIdleCallback?: (callback: IdleRequestCallback) => number;
  readonly cancelIdleCallback: (handle: number) => void;
}
