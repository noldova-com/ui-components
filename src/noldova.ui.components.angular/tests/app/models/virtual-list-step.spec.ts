/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { VirtualListStep } from "../../../src/app/models/virtual-list-step";

describe("VirtualListStep", () => {
  it("holds how far a scroll step went and how long it took", () => {
    const step = new VirtualListStep(1200, 16);

    expect([step.distance, step.milliseconds]).toEqual([1200, 16]);
  });
});
