/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { MarkdownSelectionResources } from "./markdown-selection.resources.js";

// The text of a link, or a picture's description, which Markdown ends at the first closing bracket without a partner. Which brackets have
// one is known only once the whole text is read, so each stays marked until then.
export class MarkdownSelectionLabel {
  public static mark(text: string): string {
    return text.replaceAll(MarkdownSelectionResources.linkStart, MarkdownSelectionResources.markedLinkStart)
      .replaceAll(MarkdownSelectionResources.linkEnd, MarkdownSelectionResources.markedLinkEnd);
  }

  // Brackets that pair up stay as they are, unless text in round brackets follows them, which would make them a link of their own.
  public static close(text: string): string {
    const signs = text.split(String.empty);
    const opened: number[] = [];
    for (const [index, sign] of signs.entries())
      if (sign === MarkdownSelectionResources.markedLinkStart) {
        opened.push(index);
        signs[index] = MarkdownSelectionResources.bracketEntity;
      }
      else if (sign === MarkdownSelectionResources.markedLinkEnd) {
        const start = opened.pop();
        const isPair = !Object.isUndefined(start) && signs[index + 1] !== MarkdownSelectionResources.addressStart;
        signs[index] = isPair ? MarkdownSelectionResources.linkEnd : MarkdownSelectionResources.closingBracketEntity;
        if (isPair)
          signs[start] = MarkdownSelectionResources.linkStart;
      }
    return signs.join(String.empty);
  }
}
