/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class MarkdownHighlightsResources {
  public static readonly markdownHighlightPrefix: string = "nol-markdown-";
  // Above the code's highlights, which register again after forced colors end and would otherwise come last and win.
  public static readonly markdownVariableHighlightPriority: number = 1;
}
