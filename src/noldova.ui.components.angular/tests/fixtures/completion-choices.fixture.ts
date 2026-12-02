/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { CompletionChoice } from "../../src/app/models/completion-choice";

export class CompletionChoicesFixture {
  // A command per index, each with a note and a description, so every row is described.
  public static described(count: number): readonly CompletionChoice[] {
    return Array.from({ length: count }, (_, index) => new CompletionChoice(`/command-${index}`, "Command", null, null, false, null, `What command ${index} does`));
  }

  // Commands whose every third row, from the first, is described, so a list mixes rows of both heights.
  public static mixed(count: number): readonly CompletionChoice[] {
    return Array.from({ length: count }, (_, index) => new CompletionChoice(`/command-${index}`, "Command", null, null, false, null, index % 3 === 0 ? `What command ${index} does` : null));
  }
}
