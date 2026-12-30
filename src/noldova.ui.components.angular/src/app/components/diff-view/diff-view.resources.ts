/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { DiffExpandDirection } from "../../enums/diff-expand-direction.js";
import { DiffFileStatus } from "../../enums/diff-file-status.js";
import { DiffReviewState } from "../../enums/diff-review-state.js";
import { DiffShortcut } from "../../models/diff-shortcut.js";
import type { IconName } from "../../models/icon-name.js";

export class DiffViewResources {
  public static readonly diffAcceptLabel: string = "Accept";
  public static readonly diffRejectLabel: string = "Reject";
  public static readonly diffAcceptGlyph: IconName = "check";
  public static readonly diffRejectGlyph: IconName = "close";
  public static readonly diffViewActionsLabel: string = "Diff view actions";
  public static readonly diffSideBySideLabel: string = "Side by side";
  public static readonly diffSideBySideGlyph: IconName = "vertical_split";
  public static readonly diffEmptyText: string = "No changes";
  public static readonly diffOpenFileLabel: string = "Open file";
  public static readonly diffOpenFileGlyph: IconName = "open_in_new";
  public static readonly diffIdPrefix: string = "nol-diff-view-";
  public static readonly diffReviewIdInfix: string = "-review-";
  public static readonly diffChangedCellSelector: string = ".nol-diff-cell-changed";
  public static readonly diffFileToggleSelector: string = ".nol-diff-file-toggle";
  public static readonly diffFilePathSelector: string = ".nol-diff-file-path";
  public static readonly diffShortcuts: readonly DiffShortcut[] = [
    new DiffShortcut("Alt+ArrowDown", "Next change"),
    new DiffShortcut("Alt+ArrowUp", "Previous change"),
    new DiffShortcut("Alt+Shift+ArrowDown", "Next file"),
    new DiffShortcut("Alt+Shift+ArrowUp", "Previous file")
  ];
  public static readonly diffExpandLabels: Readonly<Record<DiffExpandDirection, string>> = {
    [DiffExpandDirection.Up]: "Show lines above",
    [DiffExpandDirection.Down]: "Show lines below"
  };
  public static readonly diffExpandGlyphs: Readonly<Record<DiffExpandDirection, IconName>> = {
    [DiffExpandDirection.Up]: "keyboard_arrow_up",
    [DiffExpandDirection.Down]: "keyboard_arrow_down"
  };
  public static readonly diffStatusTexts: Readonly<Record<DiffFileStatus, string>> = {
    [DiffFileStatus.Added]: "Added",
    [DiffFileStatus.Modified]: "Modified",
    [DiffFileStatus.Deleted]: "Deleted",
    [DiffFileStatus.Renamed]: "Renamed"
  };
  public static readonly diffReviewTexts: Readonly<Record<DiffReviewState, string>> = {
    [DiffReviewState.Undecided]: "Undecided",
    [DiffReviewState.Accepted]: "Accepted",
    [DiffReviewState.Rejected]: "Rejected"
  };
  public static formatDiffCounts(additions: number, deletions: number): string {
    return `${additions} added, ${deletions} removed`;
  }
  public static formatDiffRename(oldPath: string, path: string): string {
    return `${oldPath} → ${path}`;
  }
  public static formatDiffHunkRange(oldStart: number, oldLength: number, newStart: number, newLength: number): string {
    return `@@ -${oldStart},${oldLength} +${newStart},${newLength} @@`;
  }
  public static formatDiffActionsLabel(subject: string): string {
    return `Actions for ${subject}`;
  }
  public static formatDiffHunkSubject(label: string, path: string): string {
    return `${label} in ${path}`;
  }
  public static formatDiffReviewText(state: DiffReviewState | null): string {
    return Object.isNull(state) ? DiffViewResources.diffPartlyReviewedText : DiffViewResources.diffReviewTexts[state];
  }
  public static formatDiffReviewChange(subject: string, text: string): string {
    return `${subject}: ${text}`;
  }
  public static readonly diffPartlyReviewedText: string = "Partly reviewed";
}
