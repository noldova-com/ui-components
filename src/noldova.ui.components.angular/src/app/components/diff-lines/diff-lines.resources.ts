/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DiffLineKind } from "../../enums/diff-line-kind.js";
import type { IconName } from "../../models/icon-name.js";

export class DiffLinesResources {
  public static readonly diffLinesRole: string = "group";
  public static readonly diffHeldText: string = "This file's changes are large, so they're hidden until you load them.";
  public static readonly diffLoadLabel: string = "Load diff";
  public static readonly diffCommentLabel: string = "Comment on this line";
  public static readonly diffCommentGlyph: IconName = "add_comment";
  public static readonly diffLineKeys: string = "Enter Shift+Enter";
  public static readonly diffCommentKeys: string = "Shift+Enter";
  public static readonly diffLineStopSelector: string = ".nol-diff-cell[tabindex=\"0\"]";
  public static readonly tabIndexAttribute: string = "tabindex";
  public static readonly diffLineSeparator: string = "\n";
  public static readonly diffLineSigns: Readonly<Record<DiffLineKind, string>> = {
    [DiffLineKind.Context]: " ",
    [DiffLineKind.Added]: "+",
    [DiffLineKind.Removed]: "-"
  };
  public static readonly diffLineNames: Readonly<Record<DiffLineKind, string>> = {
    [DiffLineKind.Context]: "Line",
    [DiffLineKind.Added]: "Added line",
    [DiffLineKind.Removed]: "Removed line"
  };
  public static readonly diffLineClasses: Readonly<Record<DiffLineKind, string>> = {
    [DiffLineKind.Context]: "nol-diff-cell-context",
    [DiffLineKind.Added]: "nol-diff-cell-added",
    [DiffLineKind.Removed]: "nol-diff-cell-removed"
  };
  public static formatDiffLineName(name: string, number: number): string {
    return `${name} ${number}`;
  }
}
