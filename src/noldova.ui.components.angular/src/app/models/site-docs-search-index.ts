/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { SiteDocsGroup } from "./site-docs-group.js";
import { SiteDocsOutline } from "./site-docs-outline.js";
import type { SiteDocsPage } from "./site-docs-page.js";
import { SiteDocsSearchHit } from "./site-docs-search-hit.js";
import { SiteDocsSearchResult } from "./site-docs-search-result.js";
import { SiteDocsSearchSection } from "./site-docs-search-section.js";
import { SiteDocsSearchSnippetPart } from "./site-docs-search-snippet-part.js";

export class SiteDocsSearchIndex {
  private static readonly LOCALE: string = "en";
  private static readonly WORDS: RegExp = /\S+/gu;
  private static readonly LINE: RegExp = /\r?\n/u;
  private static readonly FENCE: RegExp = /^\s*(?:```|~~~)/u;
  private static readonly PAGE_TITLE: RegExp = /^# /u;
  private static readonly SECTION_HEADING: RegExp = /^#{2,3} +(.+?)[ #]*$/u;
  private static readonly IMAGE: RegExp = /!\[[^\]]*\]\([^)]*\)/gu;
  private static readonly LINK: RegExp = /\[([^\]]*)\]\([^)]*\)/gu;
  private static readonly MARKS: RegExp = /\*\*|__|`|(?<![\p{L}\p{N}])[*_]|[*_](?![\p{L}\p{N}])/gu;
  private static readonly BLOCK_START: RegExp = /^\s*(?:>\s?|[-*+]\s+|\d+\.\s+|#{4,6}\s+)/u;
  private static readonly TABLE_RULE: RegExp = /^\s*\|?[\s:|-]*-[\s:|-]*\|?\s*$/u;
  private static readonly TABLE_BAR: RegExp = /\s*\|\s*/gu;
  private static readonly SPACES: RegExp = /\s+/gu;
  private static readonly SPECIAL: RegExp = /[.*+?^${}()|[\]\\]/gu;
  private static readonly WORD_EDGE: RegExp = /\s/u;
  private static readonly SNIPPET_LEAD: number = 40;
  private static readonly SNIPPET_LENGTH: number = 160;
  private static readonly ELLIPSIS: string = "…";
  private static readonly SPACE: string = " ";
  private static readonly ID_SEPARATOR: string = "-";
  private static readonly FIRST_SUFFIX: number = 1;

  public readonly sections: readonly SiteDocsSearchSection[];

  public constructor(groups: readonly SiteDocsGroup[]) {
    this.sections = groups.flatMap(t => t.pages.flatMap(u => SiteDocsSearchIndex.sectionsOf(u, t.label)));
  }

  public search(query: string): readonly SiteDocsSearchResult[] {
    const words = query.toLocaleLowerCase(SiteDocsSearchIndex.LOCALE).match(SiteDocsSearchIndex.WORDS) ?? [];
    if (words.length === 0)
      return [];
    const best = new Map<SiteDocsPage, SiteDocsSearchHit>();
    for (const section of this.sections) {
      const rank = section.rankOf(words);
      if (Object.isNull(rank))
        continue;
      const hits = section.hitsOf(words);
      const held = best.get(section.page);
      if (Object.isUndefined(held) || rank < held.rank || (rank === held.rank && hits > held.hits))
        best.set(section.page, new SiteDocsSearchHit(section, rank, hits));
    }
    return [...best.values()]
      .sort((a, b) => a.rank - b.rank || (a.rank === SiteDocsSearchSection.TEXT_RANK ? b.hits - a.hits : 0))
      .map(({ section, rank }) => rank === SiteDocsSearchSection.TITLE_RANK
        ? new SiteDocsSearchResult(section.page, null, null, SiteDocsSearchIndex.snippetOf(this.openingOf(section.page), words))
        : new SiteDocsSearchResult(section.page, section.heading, section.fragment, SiteDocsSearchIndex.snippetOf(section.text, words)));
  }

  private openingOf(page: SiteDocsPage): string {
    return this.sections.find(t => t.page === page && t.text !== String.empty)?.text ?? String.empty;
  }

  private static sectionsOf(page: SiteDocsPage, group: string): readonly SiteDocsSearchSection[] {
    const sections: SiteDocsSearchSection[] = [];
    const taken = new Set<string>();
    let heading: string | null = null;
    let fragment: string | null = null;
    let lines: string[] = [];
    let isInCode = false;
    for (const line of page.text.split(SiteDocsSearchIndex.LINE)) {
      if (SiteDocsSearchIndex.FENCE.test(line)) {
        isInCode = !isInCode;
        continue;
      }
      const match = isInCode ? null : SiteDocsSearchIndex.SECTION_HEADING.exec(line);
      if (Object.isNull(match)) {
        if (isInCode || !SiteDocsSearchIndex.PAGE_TITLE.test(line))
          lines.push(line);
        continue;
      }
      sections.push(new SiteDocsSearchSection(page, group, heading, fragment, SiteDocsSearchIndex.plainOf(lines)));
      heading = SiteDocsSearchIndex.inlineOf(String(match[1]));
      fragment = SiteDocsSearchIndex.freeId(SiteDocsOutline.idOf(heading), taken);
      lines = [];
    }
    sections.push(new SiteDocsSearchSection(page, group, heading, fragment, SiteDocsSearchIndex.plainOf(lines)));
    return sections;
  }

  private static freeId(base: string, taken: Set<string>): string {
    let id = base;
    for (let suffix = SiteDocsSearchIndex.FIRST_SUFFIX; taken.has(id); suffix++)
      id = `${base}${SiteDocsSearchIndex.ID_SEPARATOR}${suffix}`;
    taken.add(id);
    return id;
  }

  private static plainOf(lines: readonly string[]): string {
    return lines
      .filter(t => !SiteDocsSearchIndex.TABLE_RULE.test(t))
      .map(t => SiteDocsSearchIndex.inlineOf(t.replace(SiteDocsSearchIndex.BLOCK_START, String.empty).replace(SiteDocsSearchIndex.TABLE_BAR, SiteDocsSearchIndex.SPACE)))
      .join(SiteDocsSearchIndex.SPACE)
      .replace(SiteDocsSearchIndex.SPACES, SiteDocsSearchIndex.SPACE)
      .trim();
  }

  private static inlineOf(markdown: string): string {
    return markdown
      .replace(SiteDocsSearchIndex.IMAGE, String.empty)
      .replace(SiteDocsSearchIndex.LINK, "$1")
      .replace(SiteDocsSearchIndex.MARKS, String.empty)
      .trim();
  }

  private static snippetOf(text: string, words: readonly string[]): readonly SiteDocsSearchSnippetPart[] {
    const lower = text.toLocaleLowerCase(SiteDocsSearchIndex.LOCALE);
    const hits = words.map(t => lower.indexOf(t)).filter(t => t >= 0);
    let start = Math.max(0, (hits.length === 0 ? 0 : Math.min(...hits)) - SiteDocsSearchIndex.SNIPPET_LEAD);
    while (start > 0 && !SiteDocsSearchIndex.WORD_EDGE.test(text.charAt(start - 1)))
      start--;
    let end = Math.min(text.length, start + SiteDocsSearchIndex.SNIPPET_LENGTH);
    while (end < text.length && !SiteDocsSearchIndex.WORD_EDGE.test(text.charAt(end)))
      end++;
    const stretch = [start > 0 ? SiteDocsSearchIndex.ELLIPSIS : String.empty, text.slice(start, end).trim(), end < text.length ? SiteDocsSearchIndex.ELLIPSIS : String.empty].join(String.empty);
    const alternatives = [...words].sort((a, b) => b.length - a.length).map(t => t.replace(SiteDocsSearchIndex.SPECIAL, "\\$&"));
    return stretch.split(new RegExp(`(${alternatives.join("|")})`, "giu"))
      .map((t, index) => new SiteDocsSearchSnippetPart(t, index % 2 === 1))
      .filter(t => t.text !== String.empty);
  }
}
