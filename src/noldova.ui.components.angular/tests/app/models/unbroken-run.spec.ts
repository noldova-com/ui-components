/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { UnbrokenRun } from "../../../src/app/models/unbroken-run";

describe("UnbrokenRun", () => {
  it("finds a run of 500 characters without a space, or of the length asked for, and none in a shorter one", () => {
    const texts = ["A".repeat(500), `a word ${"A".repeat(500)} a word`, `${"A".repeat(499)} ${"A".repeat(499)}`, "\u4e2d".repeat(600), ""];

    expect(texts.map(t => UnbrokenRun.isIn(t))).toEqual([true, true, false, false, false]);
    expect([UnbrokenRun.isIn(`a ${"A".repeat(250)}`, 250), UnbrokenRun.isIn(`a ${"A".repeat(249)} a`, 250)]).toEqual([true, false]);
  });
});
