/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class CompletionMatchResources {
  public static readonly completionMatchStartParameter: string = "start";
  public static readonly completionMatchLengthParameter: string = "length";

  public static formatCompletionMatchStartOutOfRange(start: number): string {
    return `A completion match starts at a whole number of characters from 0, which ${start} is not.`;
  }
  public static formatCompletionMatchLengthOutOfRange(length: number): string {
    return `A completion match is a whole number of characters from 1 long, which ${length} is not.`;
  }
}
