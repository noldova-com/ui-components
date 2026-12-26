/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { SiteDocsOutlineEntry } from "./site-docs-outline-entry.js";

export class SiteDocsOutline {
  private static readonly MARKDOWN_HEADING: string = ".nol-site-docs-page-body .nol-markdown-heading[role=heading]";
  private static readonly HEADINGS: string = [`${SiteDocsOutline.MARKDOWN_HEADING}[aria-level="2"]`, `${SiteDocsOutline.MARKDOWN_HEADING}[aria-level="3"]`].join(", ");
  private static readonly MARKDOWN_LEVEL_OFFSET: number = 2;
  private static readonly LEVEL_ATTRIBUTE: string = "aria-level";
  private static readonly NOT_IN_ID: RegExp = /[^\p{L}\p{M}\p{N}\p{Pc} -]/gu;
  private static readonly SPACE: RegExp = / /gu;
  private static readonly ID_SEPARATOR: string = "-";
  private static readonly FALLBACK_ID: string = "section";
  private static readonly FIRST_SUFFIX: number = 1;

  public static read(root: HTMLElement): readonly SiteDocsOutlineEntry[] {
    const headings = [...root.querySelectorAll<HTMLElement>(SiteDocsOutline.HEADINGS)];
    const taken = new Set(headings.map(t => t.id).filter(t => t !== String()));
    return headings.map(heading => {
      const title = heading.textContent.trim();
      if (heading.id === String())
        heading.id = SiteDocsOutline.freeId(SiteDocsOutline.idOf(title), root.ownerDocument, taken);
      return new SiteDocsOutlineEntry(heading, heading.id, title, SiteDocsOutline.depthOf(heading));
    });
  }

  public static currentOf(entries: readonly SiteDocsOutlineEntry[], readingEdge: number, isAtEnd: boolean, viewHeight: number): SiteDocsOutlineEntry | null {
    return entries.findLast(t => {
      const top = t.heading.getBoundingClientRect().top;
      return top <= readingEdge || (isAtEnd && top < viewHeight);
    }) ?? null;
  }

  public static idOf(title: string): string {
    const id = title.toLowerCase().replace(SiteDocsOutline.NOT_IN_ID, String()).replace(SiteDocsOutline.SPACE, SiteDocsOutline.ID_SEPARATOR);
    return id === String() ? SiteDocsOutline.FALLBACK_ID : id;
  }

  private static depthOf(heading: HTMLElement): number {
    return Number(heading.getAttribute(SiteDocsOutline.LEVEL_ATTRIBUTE)) - SiteDocsOutline.MARKDOWN_LEVEL_OFFSET;
  }

  private static freeId(base: string, document: Document, taken: Set<string>): string {
    let id = base;
    for (let suffix = SiteDocsOutline.FIRST_SUFFIX; taken.has(id) || !Object.isNull(document.getElementById(id)); suffix++)
      id = `${base}${SiteDocsOutline.ID_SEPARATOR}${suffix}`;
    taken.add(id);
    return id;
  }
}
