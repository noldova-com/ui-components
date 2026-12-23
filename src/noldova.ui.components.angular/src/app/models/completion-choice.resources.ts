/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class CompletionChoiceResources {
  public static readonly completionLabelParameter: string = "label";
  public static readonly completionNoteParameter: string = "note";
  public static readonly completionGroupParameter: string = "group";
  public static readonly completionMatchParameter: string = "match";
  public static readonly completionDescriptionParameter: string = "description";
  public static readonly completionSpokenNoteParameter: string = "spokenNote";

  public static formatCompletionMatchOutOfRange(end: number, label: string): string {
    return `A completion match ends inside its label, and ${end} is past the end of "${label}".`;
  }
}
