/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class AvatarParts {
  public readonly host: HTMLElement;
  public readonly letters: HTMLElement;
  public readonly observer: ResizeObserver;

  public constructor(host: HTMLElement, letters: HTMLElement, observer: ResizeObserver) {
    this.host = host;
    this.letters = letters;
    this.observer = observer;
  }
}
