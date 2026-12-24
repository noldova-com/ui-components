/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualRowSpan } from "../../../src/app/models/virtual-row-span";

describe("VirtualRowSpan", () => {
  const span: VirtualRowSpan = new VirtualRowSpan(10, 20);

  it.each([[5, 13, 23], [10, 13, 23], [15, 10, 23], [20, 10, 23], [21, 10, 20]])("follows 3 rows added at %i to rows %i and %i", (at, first, last) => {
    expect(span.afterInsert(at, 3)).toEqual(new VirtualRowSpan(first, last));
  });

  it.each([[2, 7, 17], [12, 10, 17], [21, 10, 20]])("follows 3 rows removed at %i to rows %i and %i", (at, first, last) => {
    expect(span.afterRemove(at, 3)).toEqual(new VirtualRowSpan(first, last));
  });

  it.each([8, 10, 18, 20])("is gone once 3 rows removed at %i take one of its ends", at => {
    expect(span.afterRemove(at, 3)).toBeNull();
  });

  it("has the rows between its ends whole, and those up to the list's edge on a side where it goes on outside", () => {
    const [toRow, fromRow] = [new VirtualRowSpan(null, 20), new VirtualRowSpan(10, null)];

    expect([span.start, span.endIn(100)]).toEqual([11, 20]);
    expect([toRow.start, toRow.endIn(100)]).toEqual([0, 20]);
    expect([fromRow.start, fromRow.endIn(100)]).toEqual([11, 100]);
    expect([span.endsBefore(20), span.endsBefore(21), fromRow.endsBefore(1_000)]).toEqual([false, true, false]);
  });

  it("stays open on its side as rows are added and removed", () => {
    expect(new VirtualRowSpan(null, 20).afterInsert(0, 3)).toEqual(new VirtualRowSpan(null, 23));
    expect(new VirtualRowSpan(10, null).afterRemove(0, 3)).toEqual(new VirtualRowSpan(7, null));
  });
});
