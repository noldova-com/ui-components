/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { IconName } from "../../models/icon-name.js";

export class CompletionListResources {
  public static readonly completionListSelector: string = ".nol-completion-list";
  public static readonly completionRemoveGlyph: IconName = "close";
  public static readonly completionRemoveLabel: string = "Remove";
  public static readonly completionRemoveHint: string = "Delete removes it.";

  public static formatCompletionOption(label: string, note: string | null): string {
    return Object.isNull(note) ? label : `${label}, ${note}`;
  }
  public static formatCompletionOptionId(listId: string, index: number): string {
    return `${listId}-option-${index}`;
  }
  public static formatCompletionGroupId(listId: string, first: number): string {
    return `${listId}-group-${first}`;
  }
  public static formatCompletionRemoveHintId(listId: string): string {
    return `${listId}-remove-hint`;
  }
  public static formatCompletionDescriptionId(optionId: string): string {
    return `${optionId}-description`;
  }
  public static formatCompletionDescribedBy(descriptionId: string | null, removeHintId: string | null): string | null {
    const ids = [descriptionId, removeHintId].filter(t => !Object.isNull(t));
    return ids.length === 0 ? null : ids.join(" ");
  }
  public static formatCompletionListRoom(maxHeight: number): string {
    return `${maxHeight}px`;
  }
}
