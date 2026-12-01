/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class AddressFold {
  public static count(widths: readonly number[], chevron: number, more: number, room: number): number {
    const last = Math.max(widths.length - 1, 0);
    for (let folded = 0; folded < last; folded++) {
      const shown = widths.slice(folded).reduce((sum, width) => sum + width, 0) + (widths.length - 1 - folded) * chevron;
      if (shown + (folded > 0 ? more + chevron : 0) <= room)
        return folded;
    }
    return last;
  }
}
