/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export interface IOverlayLayerHold {
  readonly root: HTMLElement;

  move(place: DOMRectReadOnly, from?: DOMRectReadOnly | null): void;

  close(): void;
}
