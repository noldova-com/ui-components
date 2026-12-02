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
  public static readonly longLabel: string = "git-describe-the-most-recent-reachable-tag";
  public static readonly longDescription: string = "Tracks the changes to a folder's files and shares them with other copies of the folder";

  // A command per index, each with a note and a description, so every row is described.
  public static described(count: number): readonly CompletionChoice[] {
    return Array.from({ length: count }, (_, index) => new CompletionChoice(`/command-${index}`, "Command", null, null, false, null, `What command ${index} does`));
  }

  // A label and a description too long for a 12rem list, a row whose label and description fit, and a short label over a long description.
  public static cut(): readonly CompletionChoice[] {
    const description = CompletionChoicesFixture.longDescription;
    return [new CompletionChoice(CompletionChoicesFixture.longLabel, "Command", null, null, false, null, description),
      new CompletionChoice("/clear", "Command", null, null, false, null, "Clears"), new CompletionChoice("/plan", null, null, null, false, null, description)];
  }

  // Commands whose every third row, from the first, is described, so a list mixes rows of both heights.
  public static mixed(count: number): readonly CompletionChoice[] {
    return Array.from({ length: count }, (_, index) => new CompletionChoice(`/command-${index}`, "Command", null, null, false, null, index % 3 === 0 ? `What command ${index} does` : null));
  }
}
