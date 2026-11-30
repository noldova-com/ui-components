/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// A box the virtual list measures: a ResizeObserver entry's, or a row's it renders and measures within the same frame.
export interface IMeasuredBox {
  readonly target: Element;
  readonly contentRect: DOMRectReadOnly;
}
