/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualListDrag } from "../../../src/app/models/virtual-list-drag";
import { VirtualListDragRow } from "../../../src/app/models/virtual-list-drag-row";

describe("VirtualListDrag", () => {
  it.each([[[true, true], true], [[true, false], false], [[], true]] as const)("with rows drawn %j says all are drawn: %s", (drawn, isDrawn) => {
    const rows = drawn.map((t, index) => new VirtualListDragRow(index, index * 40, 40, t, t));

    const drag = new VirtualListDrag(rows, 100, true);

    expect([drag.isRead, drag.isDrawn]).toEqual([isDrawn, isDrawn]);
  });
});
