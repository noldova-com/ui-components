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
  public static readonly completionMatchesParameter: string = "matches";
  public static readonly completionDescriptionParameter: string = "description";
  public static readonly completionSpokenNoteParameter: string = "spokenNote";
  public static readonly completionImageParameter: string = "image";

  public static formatCompletionMatchOutOfRange(end: number, label: string): string {
    return `A completion match ends inside its label, and ${end} is past the end of "${label}".`;
  }
  public static formatCompletionMatchOutOfOrder(start: number, end: number): string {
    return `Completion matches stand in the label's order without overlapping, and one starts at ${start}, before the end of the previous one at ${end}.`;
  }
}
