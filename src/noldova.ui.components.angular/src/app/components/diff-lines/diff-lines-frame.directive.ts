/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Directive, type TemplateRef, input, output } from "@angular/core";

import type { DiffLineReference } from "../../models/diff-line-reference.js";

// Gives the changed lines what only the diff view shows around them: each hunk's header and end, the line numbers and the comment targets.
@Directive({
  selector: "nol-diff-lines[nolDiffLinesFrame]"
})
export class DiffLinesFrameDirective {
  public readonly hunkHeader = input.required<TemplateRef<object>>({ alias: "nolDiffLinesFrame" });
  public readonly hunkEnd = input.required<TemplateRef<object>>({ alias: "nolDiffLinesFrameEnd" });
  public readonly canOpenFiles = input.required<boolean>({ alias: "nolDiffLinesFrameCanOpenFiles" });
  public readonly lineOpenRequested = output<DiffLineReference>();
  public readonly lineCommentRequested = output<DiffLineReference>();
}
