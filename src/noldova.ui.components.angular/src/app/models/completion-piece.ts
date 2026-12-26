/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { CompletionMatch } from "./completion-match.js";

export class CompletionPiece {
  public readonly text: string;
  public readonly isMatch: boolean;

  public constructor(text: string, isMatch: boolean) {
    this.text = text;
    this.isMatch = isMatch;
  }

  public static of(label: string, matches: readonly CompletionMatch[]): readonly CompletionPiece[] {
    const pieces: CompletionPiece[] = [];
    let end = 0;
    for (const match of matches) {
      pieces.push(new CompletionPiece(label.slice(end, match.start), false), new CompletionPiece(label.slice(match.start, match.end), true));
      end = match.end;
    }
    pieces.push(new CompletionPiece(label.slice(end), false));
    return pieces.filter(t => t.text.length > 0);
  }
}
