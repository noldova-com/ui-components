/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { ArgumentOutOfRangeException } from "@noldova/context.exceptions";

import { CompletionMatchResources } from "./completion-match.resources.js";

export class CompletionMatch {
  public readonly start: number;
  public readonly length: number;

  public constructor(start: number, length: number) {
    if (!Number.isInteger(start) || start < 0)
      throw new ArgumentOutOfRangeException(CompletionMatchResources.completionMatchStartParameter, start, CompletionMatchResources.formatCompletionMatchStartOutOfRange(start));
    if (!Number.isInteger(length) || length < 1)
      throw new ArgumentOutOfRangeException(CompletionMatchResources.completionMatchLengthParameter, length, CompletionMatchResources.formatCompletionMatchLengthOutOfRange(length));

    this.start = start;
    this.length = length;
  }

  public get end(): number {
    return this.start + this.length;
  }
}
