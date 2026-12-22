/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class VirtualListStep {
  public readonly distance: number;
  public readonly milliseconds: number;

  public constructor(distance: number, milliseconds: number) {
    this.distance = distance;
    this.milliseconds = milliseconds;
  }
}
