/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT, isPlatformBrowser } from "@angular/common";
import { DestroyRef, Injectable, PLATFORM_ID, inject } from "@angular/core";

import "@noldova/context.core";

import { MarkdownMarkKind } from "../enums/markdown-mark-kind.js";
import { HighlightTokens } from "../models/highlight-tokens.js";
import { MarkdownHighlightSet } from "../models/markdown-highlight-set.js";
import { MarkdownHighlightsResources } from "./markdown-highlights.resources.js";

// The highlights a Markdown document marks its text with: the words that changed and the variables. They stay registered in forced
// colors too, where the document's styles draw them in the system's mark colors. The page's highlights are one registry for every
// Angular root on it, so each root's service shares one set with the others and the last root to go takes the set away.
@Injectable({ providedIn: "root" })
export class MarkdownHighlights {
  private static readonly shared: WeakMap<Document, MarkdownHighlightSet> = new WeakMap();

  private readonly highlights: Readonly<Record<MarkdownMarkKind, Highlight>> | null;

  public constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID)) || !inject(HighlightTokens.available)) {
      this.highlights = null;
      return;
    }
    const page = inject(DOCUMENT);
    const set = MarkdownHighlights.shared.get(page) ?? MarkdownHighlights.register(page);
    set.users++;
    this.highlights = set.highlights;
    inject(DestroyRef).onDestroy(() => {
      set.users--;
      if (set.users > 0)
        return;
      MarkdownHighlights.shared.delete(page);
      for (const kind of Object.values(MarkdownMarkKind))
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

  private static register(page: Document): MarkdownHighlightSet {
    const set = new MarkdownHighlightSet({
      [MarkdownMarkKind.Change]: new Highlight(),
      [MarkdownMarkKind.Variable]: new Highlight()
    });
    set.highlights[MarkdownMarkKind.Variable].priority = MarkdownHighlightsResources.markdownVariableHighlightPriority;
    for (const kind of Object.values(MarkdownMarkKind))
      CSS.highlights.set(MarkdownHighlights.nameOf(kind), set.highlights[kind]);
    MarkdownHighlights.shared.set(page, set);
    return set;
  }

  private static removeNothing(): void {
    return;
  }
}
