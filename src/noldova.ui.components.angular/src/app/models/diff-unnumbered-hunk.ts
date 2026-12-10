/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DiffLineKind } from "../enums/diff-line-kind.js";
import { DiffAddedLine } from "./diff-added-line.js";
import { DiffContextLine } from "./diff-context-line.js";
import { DiffHunk } from "./diff-hunk.js";
import type { DiffLine } from "./diff-line.js";
import { DiffRemovedLine } from "./diff-removed-line.js";
import type { DiffUnnumberedLine } from "./diff-unnumbered-line.js";

export class DiffUnnumberedHunk extends DiffHunk {
  public constructor(id: string, lines: readonly DiffUnnumberedLine[], section: string | null = null) {
    const oldLength = lines.filter(t => t.kind !== DiffLineKind.Added).length;
    const newLength = lines.filter(t => t.kind !== DiffLineKind.Removed).length;
    super(id, Math.min(oldLength, 1), oldLength, Math.min(newLength, 1), newLength, DiffUnnumberedHunk.numbered(lines), section);
  }

  public override get isNumbered(): boolean {
    return false;
  }

  private static numbered(lines: readonly DiffUnnumberedLine[]): DiffLine[] {
    let oldNumber = 0;
    let newNumber = 0;
    return lines.map(line => {
      switch (line.kind) {
        case DiffLineKind.Added:
          return new DiffAddedLine(++newNumber, line.text);
        case DiffLineKind.Removed:
          return new DiffRemovedLine(++oldNumber, line.text);
        default:
          return new DiffContextLine(++oldNumber, ++newNumber, line.text);
      }
    });
  }
}
