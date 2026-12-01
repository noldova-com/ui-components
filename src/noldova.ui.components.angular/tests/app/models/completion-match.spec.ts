/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ArgumentOutOfRangeException } from "@noldova/context.exceptions";

import { CompletionMatch } from "../../../src/app/models/completion-match";

describe("CompletionMatch", () => {
  it("keeps its start and length, and ends past its last character", () => {
    const match = new CompletionMatch(3, 4);

    expect([match.start, match.length, match.end]).toEqual([3, 4, 7]);
  });

  for (const start of [-1, 1.5, Number.NaN])
    it(`takes no start of ${start}, which is not a whole number from 0`, () => {
      expect(() => new CompletionMatch(start, 1))
        .toThrow(new ArgumentOutOfRangeException("start", start, `A completion match starts at a whole number of characters from 0, which ${start} is not.`));
    });

  for (const length of [0, -2, 0.5])
    it(`takes no length of ${length}, which is not a whole number from 1`, () => {
      expect(() => new CompletionMatch(0, length))
        .toThrow(new ArgumentOutOfRangeException("length", length, `A completion match is a whole number of characters from 1 long, which ${length} is not.`));
    });
});
