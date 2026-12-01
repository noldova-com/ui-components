/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

// What a virtual list's view shows: its first row in view, with how far above the view's top that row starts, and its selected row.
export class VirtualListShown {
  public constructor(public readonly first: string, public readonly selected: string | null) {
  }
}
