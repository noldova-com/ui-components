/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TestBed } from "@angular/core/testing";

import { HighlightTokens } from "../../../src/app/models/highlight-tokens";

describe("HighlightTokens", () => {
  it("finds the page's CSS Highlight API unless another answer is provided", () => {
    expect(TestBed.inject(HighlightTokens.available)).toBe(true);
  });

  it("finds the CSS Highlight API only where a scope has both its Highlight constructor and its highlight registry", () => {
    const registry = new Map<string, unknown>();
    const highlight = (): void => undefined;

    expect([
      HighlightTokens.isAvailableIn({ Highlight: highlight, CSS: { highlights: registry } }),
      HighlightTokens.isAvailableIn({ CSS: { highlights: registry } }),
      HighlightTokens.isAvailableIn({ Highlight: highlight, CSS: {} }),
      HighlightTokens.isAvailableIn({ Highlight: highlight }),
      HighlightTokens.isAvailableIn({})
    ]).toEqual([true, false, false, false, false]);
  });
});
