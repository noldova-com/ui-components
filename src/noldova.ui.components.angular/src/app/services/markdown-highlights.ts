/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { isPlatformBrowser } from "@angular/common";
import { DestroyRef, Injectable, PLATFORM_ID, inject } from "@angular/core";

import "@noldova/context.core";

import { MarkdownMarkKind } from "../enums/markdown-mark-kind.js";
import { HighlightTokens } from "../models/highlight-tokens.js";
import { MarkdownHighlightsResources } from "./markdown-highlights.resources.js";

// The highlights a Markdown document marks its text with: the words that changed and the variables. They stay registered in forced
// colors too, where the document's styles draw them in the system's mark colors.
@Injectable({ providedIn: "root" })
export class MarkdownHighlights {
  private readonly highlights: Readonly<Record<MarkdownMarkKind, Highlight>> | null =
    isPlatformBrowser(inject(PLATFORM_ID)) && inject(HighlightTokens.available) ? MarkdownHighlights.createHighlights() : null;

  public constructor() {
    if (Object.isNull(this.highlights))
      return;
    const highlights = this.highlights;
    const kinds = Object.values(MarkdownMarkKind);
    for (const kind of kinds)
      CSS.highlights.set(MarkdownHighlights.nameOf(kind), highlights[kind]);
    inject(DestroyRef).onDestroy(() => {
      for (const kind of kinds)
        CSS.highlights.delete(MarkdownHighlights.nameOf(kind));
    });
  }

  public add(kind: MarkdownMarkKind, ranges: readonly StaticRange[]): () => void {
    const highlights = this.highlights;
    if (Object.isNull(highlights))
      return MarkdownHighlights.removeNothing;
    const highlight = highlights[kind];
    for (const range of ranges)
      highlight.add(range);
    return () => {
      for (const range of ranges)
        highlight.delete(range);
    };
  }

  public static nameOf(kind: MarkdownMarkKind): string {
    return `${MarkdownHighlightsResources.markdownHighlightPrefix}${kind.toLowerCase()}`;
  }

  private static createHighlights(): Readonly<Record<MarkdownMarkKind, Highlight>> {
    return {
      [MarkdownMarkKind.Change]: new Highlight(),
      [MarkdownMarkKind.Variable]: new Highlight()
    };
  }

  private static removeNothing(): void {
    return;
  }
}
