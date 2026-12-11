/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class LinkReferenceAge {
  public readonly short: string;
  public readonly full: string;

  public constructor(short: string, full: string) {
    this.short = short;
    this.full = full;
  }
}
