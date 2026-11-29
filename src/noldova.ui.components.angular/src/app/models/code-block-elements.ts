/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ElementRef, Signal } from "@angular/core";

// The elements of a code block's template its behavior measures and fills, which the component queries.
export class CodeBlockElements {
  public readonly text: Signal<ElementRef<HTMLElement>>;
  public readonly body: Signal<ElementRef<HTMLElement>>;
  public readonly advanceOne: Signal<ElementRef<HTMLElement>>;
  public readonly advanceRun: Signal<ElementRef<HTMLElement>>;

  public constructor(text: Signal<ElementRef<HTMLElement>>, body: Signal<ElementRef<HTMLElement>>, advanceOne: Signal<ElementRef<HTMLElement>>, advanceRun: Signal<ElementRef<HTMLElement>>) {
    this.text = text;
    this.body = body;
    this.advanceOne = advanceOne;
    this.advanceRun = advanceRun;
  }
}
