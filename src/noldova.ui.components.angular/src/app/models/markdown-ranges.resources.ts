/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class MarkdownRangesResources {
  public static readonly markdownWordPattern: RegExp = /[\p{L}\p{N}_]+|[^\p{L}\p{N}_\s]/gu;
  public static readonly markdownWordLookahead: number = 64;
  public static readonly markdownFencePattern: RegExp = /^ {0,3}(?:`{3,}|~{3,})/;
  public static readonly markdownAddressSpacePattern: RegExp = /[ \t\r\n]/;
  public static readonly markdownBlockTags: ReadonlySet<string> = new Set(["ADDRESS", "ARTICLE", "ASIDE", "BLOCKQUOTE", "BR", "DD", "DETAILS", "DIV",
    "DL", "DT", "FIGCAPTION", "FIGURE", "FOOTER", "H1", "H2", "H3", "H4", "H5", "H6", "HEADER", "HR", "LI", "MAIN", "NAV", "OL", "P", "PRE", "SECTION",
    "SUMMARY", "TABLE", "TBODY", "TD", "TFOOT", "TH", "THEAD", "TR", "UL"]);
  public static readonly markdownBlockBreak: string = "\n";
  public static readonly variableOpen: string = "{";
  public static readonly variableClose: string = "}";
}
