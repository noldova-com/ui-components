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
  public readonly matches: readonly CompletionMatch[];
  public readonly description: string | null;
  public readonly spokenNote: string | null;
  public readonly image: string | null;

  public constructor(label: string, note: string | null = null, icon: IconName | null = null, group: string | null = null, isRemovable: boolean = false,
    matches: CompletionMatch | readonly CompletionMatch[] | null = null, description: string | null = null, spokenNote: string | null = null, image: string | null = null) {
    ArgumentException.throwIfNullOrWhitespace(label, CompletionChoiceResources.completionLabelParameter);
    if (!Object.isNull(note))
      ArgumentException.throwIfNullOrWhitespace(note, CompletionChoiceResources.completionNoteParameter);
    if (!Object.isNull(group))
      ArgumentException.throwIfNullOrWhitespace(group, CompletionChoiceResources.completionGroupParameter);
    if (!Object.isNull(description))
      ArgumentException.throwIfNullOrWhitespace(description, CompletionChoiceResources.completionDescriptionParameter);
    if (!Object.isNull(spokenNote))
      ArgumentException.throwIfNullOrWhitespace(spokenNote, CompletionChoiceResources.completionSpokenNoteParameter);
    if (!Object.isNull(image))
      ArgumentException.throwIfNullOrWhitespace(image, CompletionChoiceResources.completionImageParameter);
    const given = Object.isNull(matches) ? [] : [matches].flat();
    CompletionChoice.checkMatches(label, given);

    this.label = label;
    this.note = note;
    this.icon = icon;
    this.group = group;
    this.isRemovable = isRemovable;
    this.matches = given;
    this.description = description;
    this.spokenNote = spokenNote;
    this.image = image;
  }

  private static checkMatches(label: string, matches: readonly CompletionMatch[]): void {
    let end = 0;
    for (const match of matches) {
      if (match.start < end)
        throw new ArgumentOutOfRangeException(CompletionChoiceResources.completionMatchesParameter, match.start, CompletionChoiceResources.formatCompletionMatchOutOfOrder(match.start, end));
      if (match.end > label.length)
        throw new ArgumentOutOfRangeException(CompletionChoiceResources.completionMatchesParameter, match.end, CompletionChoiceResources.formatCompletionMatchOutOfRange(match.end, label));
      end = match.end;
    }
  }
}
