/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { SiteDocsFragments } from "./site-docs-fragments.js";
import { SiteDocsOutlineEntry } from "./site-docs-outline-entry.js";

export class SiteDocsOutline {
  private static readonly MARKDOWN_HEADING: string = ".nol-site-docs-page-body .nol-markdown-heading[role=heading]";
  private static readonly HEADINGS: string = [`${SiteDocsOutline.MARKDOWN_HEADING}[aria-level="2"]`, `${SiteDocsOutline.MARKDOWN_HEADING}[aria-level="3"]`].join(", ");
  private static readonly MARKDOWN_LEVEL_OFFSET: number = 2;
  private static readonly LEVEL_ATTRIBUTE: string = "aria-level";

  // Another element of the document may hold a section's name as its id, so the heading's id can differ from the section the address names.
  public static read(root: HTMLElement): readonly SiteDocsOutlineEntry[] {
    const headings = [...root.querySelectorAll<HTMLElement>(SiteDocsOutline.HEADINGS)];
    const fragments = new SiteDocsFragments(root.id);
    return headings.map(heading => {
      const title = heading.textContent.trim();
      if (heading.id === String())
        heading.id = SiteDocsFragments.freeOf(SiteDocsFragments.of(title), t => !Object.isNull(root.ownerDocument.getElementById(t)));
      return new SiteDocsOutlineEntry(heading, heading.id, fragments.take(title), title, SiteDocsOutline.depthOf(heading));
    });
  }

  public static currentOf(entries: readonly SiteDocsOutlineEntry[], readingEdge: number, isAtEnd: boolean, viewHeight: number): SiteDocsOutlineEntry | null {
    return entries.findLast(t => {
      const top = t.heading.getBoundingClientRect().top;
      return top <= readingEdge || (isAtEnd && top < viewHeight);
    }) ?? null;
  }

  private static depthOf(heading: HTMLElement): number {
    return Number(heading.getAttribute(SiteDocsOutline.LEVEL_ATTRIBUTE)) - SiteDocsOutline.MARKDOWN_LEVEL_OFFSET;
  }
}
