/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { AddressFold } from "../../../src/app/models/address-fold";

describe("AddressFold", () => {
  it("folds none while every segment and chevron fits the room", () => {
    expect(AddressFold.count([20, 60, 50, 30], 10, 24, 190)).toBe(0);
  });

  it("folds the fewest leading segments that make the rest, with More and its chevron, fit the room", () => {
    expect([249, 194, 124, 123].map(t => AddressFold.count([80, 60, 50, 30], 10, 24, t))).toEqual([1, 1, 2, 3]);
    expect(AddressFold.count([20, 60, 50, 30], 10, 24, 189)).toBe(2);
  });

  it("keeps the last segment shown however small the room, and folds nothing with one segment or none", () => {
    expect([AddressFold.count([20, 60, 50, 300], 10, 24, 40), AddressFold.count([300], 10, 24, 40), AddressFold.count([], 10, 24, 40)]).toEqual([3, 0, 0]);
  });
});
