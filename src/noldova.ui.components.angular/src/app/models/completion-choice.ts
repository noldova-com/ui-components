/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";
import { ArgumentException, ArgumentOutOfRangeException } from "@noldova/context.exceptions";

import { CompletionChoiceResources } from "./completion-choice.resources.js";
import type { CompletionMatch } from "./completion-match.js";
import type { IconName } from "./icon-name.js";

export class CompletionChoice {
  public readonly label: string;
  public readonly note: string | null;
  public readonly icon: IconName | null;
  public readonly group: string | null;
  public readonly isRemovable: boolean;
  public readonly match: CompletionMatch | null;
  public readonly description: string | null;
  public readonly spokenNote: string | null;

  public constructor(label: string, note: string | null = null, icon: IconName | null = null, group: string | null = null, isRemovable: boolean = false,
    match: CompletionMatch | null = null, description: string | null = null, spokenNote: string | null = null) {
    ArgumentException.throwIfNullOrWhitespace(label, CompletionChoiceResources.completionLabelParameter);
    if (!Object.isNull(note))
      ArgumentException.throwIfNullOrWhitespace(note, CompletionChoiceResources.completionNoteParameter);
    if (!Object.isNull(group))
      ArgumentException.throwIfNullOrWhitespace(group, CompletionChoiceResources.completionGroupParameter);
    if (!Object.isNull(description))
      ArgumentException.throwIfNullOrWhitespace(description, CompletionChoiceResources.completionDescriptionParameter);
    if (!Object.isNull(spokenNote))
      ArgumentException.throwIfNullOrWhitespace(spokenNote, CompletionChoiceResources.completionSpokenNoteParameter);
    if (!Object.isNull(match) && match.end > label.length)
      throw new ArgumentOutOfRangeException(CompletionChoiceResources.completionMatchParameter, match.end, CompletionChoiceResources.formatCompletionMatchOutOfRange(match.end, label));

    this.label = label;
    this.note = note;
    this.icon = icon;
    this.group = group;
    this.isRemovable = isRemovable;
    this.match = match;
    this.description = description;
    this.spokenNote = spokenNote;
  }
}
