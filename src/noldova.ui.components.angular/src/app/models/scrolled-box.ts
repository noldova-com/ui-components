/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class ScrolledBox {
  public readonly element: Element;
  public readonly width: number;
  public readonly height: number;
  private readonly top: number;
  private readonly left: number;

  public constructor(element: Element) {
    const { width, height } = element.getBoundingClientRect();
    this.element = element;
    this.width = width;
    this.height = height;
    this.top = element.scrollTop;
    this.left = element.scrollLeft;
  }

  public restore(): void {
    this.element.scrollTop = this.top;
    this.element.scrollLeft = this.left;
  }

  public hasScrolled(): boolean {
    return this.element.scrollTop !== this.top || this.element.scrollLeft !== this.left;
  }
}
