/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class MarkdownPlainTextResources {
  public static readonly markdownFenceLine: RegExp = /^ {0,3}(`{3,}(?!`)(?!.*`)|~{3,})(.*)$/u;
  public static readonly markdownRuleLine: RegExp = /^ {0,3}([-*_])(?: *\1){2,} *$/u;
  public static readonly markdownTableRuleLine: RegExp = /^[ :|-]+$/u;
  public static readonly markdownTableEdge: string = "|";
  public static readonly markdownTableRule: string = "-";
  public static readonly markdownQuoteStart: RegExp = /^ {0,3}>(?: ?>)* ?/u;
  public static readonly markdownHeadingStart: RegExp = /^ {0,3}#{1,6} +/u;
  public static readonly markdownBulletStart: RegExp = /^( *)[-*+] +/u;
  public static readonly markdownBullet: string = "$1• ";
  // Each mark within a line, the first that starts at a place taken: an escaped sign, a code span, a link or an image, a pair of single marks, and double marks.
  public static readonly markdownInlineMarks: RegExp = new RegExp([
    String.raw`\\([!-/:-@[-\x60{-~])`,
    String.raw`(?<!\x60)(\x60+)(?!\x60)([^\x60]+)\2(?!\x60)`,
    String.raw`!?\[([^[\]]*)\]\([^()\s]*(?: "[^"]*")?\)`,
    String.raw`(?<![\w*])\*(?![\s*])([^*]*(?<!\s))\*(?![\w*])`,
    String.raw`(?<![\w_])_(?![\s_])([^_]*(?<!\s))_(?![\w_])`,
    String.raw`\*\*|~~|(?<!\w)__(?=\S)|(?<=\S)__(?!\w)`
  ].join("|"), "gu");
}
