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
  public static readonly markdownLinkDestinationPattern: RegExp = /\]\([^()]*\)/g;
  public static readonly variableOpen: string = "{";
  public static readonly variableClose: string = "}";
}
