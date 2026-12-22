/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { HalfCovered } from "./half-covered.ts";

describe("A suite", () => {
  it("passes", () => {
    assert.equal(HalfCovered.covered(), 1);
  });

  describe("within it", () => {
    it("fails", () => {
      assert.fail("It fails on purpose.");
    });
  });

  it.todo("is still to do", () => {
    assert.fail("It fails on purpose, and fails no run.");
  });
});

it("fails outside a suite", () => {
  assert.fail("It fails on purpose.");
});
