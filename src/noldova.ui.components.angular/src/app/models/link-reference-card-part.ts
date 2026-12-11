/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class LinkReferenceCardPart {
  public readonly part: string;
  public readonly isGiven: boolean;

  public constructor(part: string, isGiven: boolean) {
    this.part = part;
    this.isGiven = isGiven;
  }
}
