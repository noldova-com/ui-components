/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualListFocusPlace } from "../../../src/app/models/virtual-list-focus-place";

describe("VirtualListFocusPlace", () => {
  const place = new VirtualListFocusPlace(100, 140);

  it("is shown in a view that has any of it, and not in one that ends where it begins or begins where it ends", () => {
    expect([place.isShown(139, 50), place.isShown(51, 50), place.isShown(110, 10), place.isShown(140, 50), place.isShown(50, 50)])
      .toEqual([true, true, true, false, false]);
  });

  it("is whole in a view that has all of it, or cuts off up to a pixel at either end", () => {
    expect([place.isWhole(100, 40), place.isWhole(101, 40), place.isWhole(99, 40), place.isWhole(101.5, 60), place.isWhole(80, 58.5)])
      .toEqual([true, true, true, false, false]);
  });
});
