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
});
