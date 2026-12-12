/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { MarkdownMarkKind } from "../enums/markdown-mark-kind.js";

// The Markdown highlights a page registers once, and how many Angular roots on the page use them.
export class MarkdownHighlightSet {
  public readonly highlights: Readonly<Record<MarkdownMarkKind, Highlight>>;
  public users: number = 0;

  public constructor(highlights: Readonly<Record<MarkdownMarkKind, Highlight>>) {
    this.highlights = highlights;
  }
}
