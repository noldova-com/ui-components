/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { MarkdownSelectionResources } from "./markdown-selection.resources.js";

// One block of a selection's Markdown, and whether it needs an empty line before it and after it.
export class MarkdownSelectionBlock {
  public readonly text: string;
  public readonly isApartAbove: boolean;
  public readonly isApartBelow: boolean;

  public constructor(text: string, isApartAbove: boolean, isApartBelow: boolean = isApartAbove) {
    this.text = text;
    this.isApartAbove = isApartAbove;
    this.isApartBelow = isApartBelow;
  }

  public static join(blocks: readonly MarkdownSelectionBlock[]): string {
    let text = String.empty;
    for (const [index, block] of blocks.entries()) {
      if (index > 0)
        text += block.isApartAbove || blocks[index - 1]?.isApartBelow === true ? MarkdownSelectionResources.paragraphBreak : MarkdownSelectionResources.lineBreak;
      text += block.text;
    }
    return text;
  }
}
