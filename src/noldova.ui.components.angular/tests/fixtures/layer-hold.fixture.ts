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
  public from: DOMRectReadOnly | null;
  public isClosed: boolean = false;

  public constructor(root: HTMLElement, place: DOMRectReadOnly, takesFocus: boolean, from: DOMRectReadOnly | null) {
    this.root = root;
    this.place = place;
    this.takesFocus = takesFocus;
    this.from = from;
  }

  public move(place: DOMRectReadOnly, from: DOMRectReadOnly | null = null): void {
    this.place = place;
    this.from = from;
  }

  public close(): void {
    this.isClosed = true;
    this.root.remove();
  }
}
