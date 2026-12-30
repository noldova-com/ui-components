/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DiffSide } from "../enums/diff-side.js";
import type { CodeLanguage } from "./code-language.js";
import type { CodeToken } from "./code-token.js";
import type { DiffLine } from "./diff-line.js";

// One hunk's colors in one language, and the reading of them, which stops once the hunk or its language is no longer shown.
export class DiffHunkTokens {
  private readonly reading: AbortController;
  private readonly lines: Readonly<Record<DiffSide, Map<DiffLine, readonly CodeToken[]>>>;

  public readonly language: CodeLanguage;

  public constructor(language: CodeLanguage) {
    this.reading = new AbortController();
    this.lines = { [DiffSide.Old]: new Map(), [DiffSide.New]: new Map() };
    this.language = language;
  }

  public get signal(): AbortSignal {
    return this.reading.signal;
  }

  public of(line: DiffLine, side: DiffSide): readonly CodeToken[] | undefined {
    return this.lines[side].get(line);
  }

  public place(line: DiffLine, side: DiffSide, tokens: readonly CodeToken[]): void {
    this.lines[side].set(line, tokens);
  }

  public stop(): void {
    this.reading.abort();
  }
}
