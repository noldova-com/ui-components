/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// A row drawn with plain elements only, for a fast scroll, and the end it gives the row after it.
export class VirtualRowLight {
  public readonly element: Element;
  public readonly end: string | null;

  public constructor(element: Element, end: string | null = null) {
    this.element = element;
    this.end = end;
  }
}
