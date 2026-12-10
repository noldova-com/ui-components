/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DiffLineKind } from "../../../src/app/enums/diff-line-kind";
import { DiffUnnumberedLine } from "../../../src/app/models/diff-unnumbered-line";

describe("DiffUnnumberedLine", () => {
  it("holds its kind and its text", () => {
    const line = new DiffUnnumberedLine(DiffLineKind.Removed, "const b = 1;");

    expect([line.kind, line.text]).toEqual([DiffLineKind.Removed, "const b = 1;"]);
  });
});
