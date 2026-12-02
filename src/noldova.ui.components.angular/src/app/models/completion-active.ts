/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { CompletionChoice } from "./completion-choice.js";

export class CompletionActive {
  public readonly index: number;
  public readonly choices: readonly CompletionChoice[];

  public constructor(index: number, choices: readonly CompletionChoice[]) {
    this.index = index;
    this.choices = choices;
  }
}
