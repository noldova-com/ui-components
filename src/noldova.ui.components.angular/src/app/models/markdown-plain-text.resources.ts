/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class MarkdownPlainTextResources {
  public static readonly markdownFence: RegExp = /`{3}|~{3}/u;
  public static readonly markdownParagraphBreak: string = "\n\n";
  public static readonly markdownTick: string = "`";
  // An escape, a code span of more than one tick, and an indented line, which can be code.
  public static readonly markdownUnsure: RegExp = /\\|``|^(?: {4}|\t)/mu;
  // Code in a line, a heading's start, and bold text that starts with a word, code or a bracket, with no `*` within it and no word or path right around it.
  public static readonly markdownSureMarks: RegExp =
    /`([^`]+)`|^#{1,6} +(?=\S)|(?<![\w*/])\*\*(?=[\p{L}\p{N}`("[])((?:[^*`]|`[^*`]+`)+)(?<![\s/])\*\*(?![\w*/])/gmu;
}
