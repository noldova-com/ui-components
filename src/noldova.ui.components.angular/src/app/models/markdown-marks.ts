/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DestroyRef, ElementRef, afterNextRender, afterRenderEffect, inject, untracked } from "@angular/core";

import "@noldova/context.core";

import { MarkdownMarkKind } from "../enums/markdown-mark-kind.js";
import type { IMarkdownMarksSource } from "../interfaces/i-markdown-marks-source.js";
import { MarkdownHighlights } from "../services/markdown-highlights.js";
import { MarkdownParser } from "../services/markdown.parser.js";
import { MarkdownRanges } from "./markdown-ranges.js";

// Marks a Markdown document's shown text: the spans of its source that changed and its variables, in the code as they are, and in the
// preview by their words. The code's lines and the preview draw after the document does, and again once their highlighter or parser
// loads, so the marks are found again after each change to the document's elements, as well as after each change to what it marks.
export class MarkdownMarks {
  private readonly highlights: MarkdownHighlights = inject(MarkdownHighlights);
  private readonly parser: MarkdownParser = inject(MarkdownParser);
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly source: IMarkdownMarksSource;
  private readonly destroyRef: DestroyRef = inject(DestroyRef);
  private removals: readonly (() => void)[] = [];

  public constructor(source: IMarkdownMarksSource) {
    this.source = source;
    afterRenderEffect(() => {
      source.text();
      source.changes();
      source.variables();
      source.shown();
      source.isSource();
      this.mark();
    });
    afterNextRender(() => {
      const changes = new MutationObserver(() => this.mark());
      changes.observe(this.host, { childList: true, subtree: true, characterData: true });
      this.destroyRef.onDestroy(() => changes.disconnect());
    });
    this.destroyRef.onDestroy(() => this.clear());
  }

  private mark(): void {
    this.clear();
    const source = this.source;
    const root = untracked(source.shown);
    if (Object.isNull(root))
      return;
    const isSource = untracked(source.isSource);
    const ranges = new MarkdownRanges(root, !isSource);
    const changes = untracked(source.changes);
    const parser = this.parser.parser();
    let changed: readonly StaticRange[] = [];
    if (isSource)
      changed = ranges.ofSpans(changes);
    else if (!Object.isUndefined(parser))
      changed = ranges.ofSourceSpans(untracked(source.text), changes, parser.helpers);
    const variables = ranges.ofVariables(untracked(source.variables));
    this.removals = [this.highlights.add(MarkdownMarkKind.Change, changed), this.highlights.add(MarkdownMarkKind.Variable, variables)];
  }

  private clear(): void {
    for (const remove of this.removals)
      remove();
    this.removals = [];
  }
}
