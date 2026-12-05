/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class CanvasCollapse<T> {
  public readonly collapsed: T;
  public readonly reopened: T;

  public constructor(collapsed: T, reopened: T) {
    this.collapsed = collapsed;
    this.reopened = reopened;
  }
}
