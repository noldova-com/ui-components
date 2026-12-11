/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class MarkdownRangesResources {
  public static readonly markdownSpacePattern: RegExp = /\s+/u;
  public static readonly markdownEndMarksPattern: RegExp = /^[*_`~#>|[\]()!-]+|[*_`~#>|[\]()!-]+$/gu;
  public static readonly variableOpen: string = "{";
  public static readonly variableClose: string = "}";
}
