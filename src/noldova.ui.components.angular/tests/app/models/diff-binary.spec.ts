/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DiffException } from "../../../src/app/exceptions/diff.exception";
import { DiffBinary } from "../../../src/app/models/diff-binary";

describe("DiffBinary", () => {
  it("has no hunks and says the file is binary, with no note or detail, when the app gives no words", () => {
    const content = new DiffBinary();

    expect([content.hunks, content.isPending, content.stateText, content.note, content.detail]).toEqual([[], false, "This file is binary, so its changes aren't shown.", null, null]);
  });

  it("holds the app's message, note and detail", () => {
    const content = new DiffBinary("logo.png is a binary file, so there's no text to compare.", "binary, changed", "Size: 12.4 KB → 13.1 KB.");

    expect([content.hunks, content.stateText, content.note, content.detail])
      .toEqual([[], "logo.png is a binary file, so there's no text to compare.", "binary, changed", "Size: 12.4 KB → 13.1 KB."]);
  });

  it("refuses an empty message, note or detail", () => {
    expect(() => new DiffBinary(" ")).toThrow(new DiffException("A binary file's message must not be empty."));
    expect(() => new DiffBinary("Binary.", "")).toThrow(new DiffException("A binary file's note must not be empty."));
    expect(() => new DiffBinary("Binary.", "binary, added", " ")).toThrow(new DiffException("A binary file's detail must not be empty."));
  });
});
