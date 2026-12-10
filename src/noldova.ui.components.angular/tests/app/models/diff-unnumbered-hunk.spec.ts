/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DiffLineKind } from "../../../src/app/enums/diff-line-kind";
import { DiffSide } from "../../../src/app/enums/diff-side";
import { DiffException } from "../../../src/app/exceptions/diff.exception";
import { DiffAddedLine } from "../../../src/app/models/diff-added-line";
import { DiffContextLine } from "../../../src/app/models/diff-context-line";
import { DiffRemovedLine } from "../../../src/app/models/diff-removed-line";
import { DiffUnnumberedHunk } from "../../../src/app/models/diff-unnumbered-hunk";
import { DiffUnnumberedLine } from "../../../src/app/models/diff-unnumbered-line";

describe("DiffUnnumberedHunk", () => {
  it("is not numbered, and counts its lines from 1 on each side, in order, so they pair and color as a numbered hunk's do", () => {
    const hunk = new DiffUnnumberedHunk("h1", [new DiffUnnumberedLine(DiffLineKind.Context, "a"), new DiffUnnumberedLine(DiffLineKind.Removed, "bb"),
      new DiffUnnumberedLine(DiffLineKind.Added, "ccc"), new DiffUnnumberedLine(DiffLineKind.Added, "dddd")], "function read()");

    expect([hunk.isNumbered, hunk.id, hunk.oldStart, hunk.oldLength, hunk.newStart, hunk.newLength, hunk.section]).toEqual([false, "h1", 1, 2, 1, 3, "function read()"]);
    expect(hunk.lines).toEqual([new DiffContextLine(1, 1, "a"), new DiffRemovedLine(2, "bb"), new DiffAddedLine(2, "ccc"), new DiffAddedLine(3, "dddd")]);
    expect(hunk.lines.map(t => t.side)).toEqual([DiffSide.New, DiffSide.Old, DiffSide.New, DiffSide.New]);
    expect([hunk.changedLineCount, hunk.characterCount]).toEqual([3, 10]);
  });

  it("starts an empty side at 0, as an added file's old side, and has no section by default", () => {
    const added = new DiffUnnumberedHunk("h1", [new DiffUnnumberedLine(DiffLineKind.Added, "a")]);
    const removed = new DiffUnnumberedHunk("h2", [new DiffUnnumberedLine(DiffLineKind.Removed, "a")]);
    const empty = new DiffUnnumberedHunk("h3", []);

    expect([added.oldStart, added.oldLength, added.newStart, added.newLength, added.section]).toEqual([0, 0, 1, 1, null]);
    expect([removed.oldStart, removed.oldLength, removed.newStart, removed.newLength]).toEqual([1, 1, 0, 0]);
    expect([empty.oldStart, empty.oldLength, empty.newStart, empty.newLength, empty.lines]).toEqual([0, 0, 0, 0, []]);
  });

  it("refuses an empty id, as a numbered hunk does", () => {
    expect(() => new DiffUnnumberedHunk(" ", [])).toThrow(new DiffException("A hunk's id must not be empty."));
  });
});
