/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { CompletionChoice } from "./completion-choice.js";

export class CompletionRun {
  public readonly group: string | null;
  public readonly first: number;
  public readonly choices: readonly CompletionChoice[];

  public constructor(group: string | null, first: number, choices: readonly CompletionChoice[]) {
    this.group = group;
    this.first = first;
    this.choices = choices;
  }

  public static of(choices: readonly CompletionChoice[]): readonly CompletionRun[] {
    const runs: CompletionRun[] = [];
    let first = 0;
    choices.forEach((choice, index) => {
      const next = choices.at(index + 1);
      if (Object.isUndefined(next) || next.group !== choice.group) {
        runs.push(new CompletionRun(choice.group, first, choices.slice(first, index + 1)));
        first = index + 1;
      }
    });
    return runs;
  }
}
