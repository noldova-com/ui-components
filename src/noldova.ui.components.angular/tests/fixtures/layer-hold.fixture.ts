/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IOverlayLayerHold } from "../../src/app/interfaces/i-overlay-layer-hold";

export class LayerHoldFixture implements IOverlayLayerHold {
  public readonly root: HTMLElement;
  public readonly takesFocus: boolean;
  public place: DOMRectReadOnly;
  public isClosed: boolean = false;

  public constructor(root: HTMLElement, place: DOMRectReadOnly, takesFocus: boolean) {
    this.root = root;
    this.place = place;
    this.takesFocus = takesFocus;
  }

  public move(place: DOMRectReadOnly): void {
    this.place = place;
  }

  public close(): void {
    this.isClosed = true;
    this.root.remove();
  }
}
