/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { MarkdownIt } from "markdown-it";

import "@noldova/context.core";

import { MarkdownNodeKind } from "../enums/markdown-node-kind.js";
import type { MarkdownNode } from "./markdown.node.js";
import { MarkdownReader } from "./markdown.reader.js";
import { SiteDocsFragments } from "./site-docs-fragments.js";
import type { SiteDocsGroup } from "./site-docs-group.js";
import type { SiteDocsPage } from "./site-docs-page.js";
import { SiteDocsSearchHit } from "./site-docs-search-hit.js";
import { SiteDocsSearchResult } from "./site-docs-search-result.js";
import { SiteDocsSearchSection } from "./site-docs-search-section.js";
import { SiteDocsSearchSnippetPart } from "./site-docs-search-snippet-part.js";

export class SiteDocsSearchIndex {
  private static readonly LOCALE: string = "en";
  private static readonly WORDS: RegExp = /\S+/gu;
  private static readonly SPACES: RegExp = /\s+/gu;
  private static readonly SPECIAL: RegExp = /[.*+?^${}()|[\]\\]/gu;
  private static readonly WORD_EDGE: RegExp = /\s/u;
  private static readonly SNIPPET_LEAD: number = 40;
  private static readonly SNIPPET_LENGTH: number = 160;
  private static readonly ELLIPSIS: string = "…";
  private static readonly SPACE: string = " ";
  private static readonly SECTION_LEVELS: ReadonlySet<number> = new Set([2, 3]);
  private static readonly TITLE_LEVEL: number = 1;
  // The kinds of a page's text that stand apart from what is beside them, so a space parts their words.
  private static readonly BLOCKS: ReadonlySet<MarkdownNodeKind> = new Set([MarkdownNodeKind.Paragraph, MarkdownNodeKind.Heading, MarkdownNodeKind.ListItem, MarkdownNodeKind.TaskItem,
    MarkdownNodeKind.Code, MarkdownNodeKind.TableHeaderCell, MarkdownNodeKind.TableCell]);

  public readonly sections: readonly SiteDocsSearchSection[];

  // Reads the pages with the parser that draws them, so a section's name here is the one its heading gets; without it only titles and groups are found.
  public constructor(groups: readonly SiteDocsGroup[], contentId: string, parser: MarkdownIt | null) {
    this.sections = groups.flatMap(t => t.pages.flatMap(u => Object.isNull(parser)
      ? [new SiteDocsSearchSection(u, t.label, null, null, String.empty)]
      : SiteDocsSearchIndex.sectionsOf(u, t.label, contentId, new MarkdownReader().read(parser, u.text, false))));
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

  private static sectionsOf(page: SiteDocsPage, group: string, contentId: string, nodes: readonly MarkdownNode[]): readonly SiteDocsSearchSection[] {
    const sections: SiteDocsSearchSection[] = [];
    const fragments = new SiteDocsFragments(contentId);
    let heading: string | null = null;
    let fragment: string | null = null;
    let text = String.empty;
    const add = (): void => {
      sections.push(new SiteDocsSearchSection(page, group, heading, fragment, text.replace(SiteDocsSearchIndex.SPACES, SiteDocsSearchIndex.SPACE).trim()));
    };
    for (const node of nodes) {
      if (node.kind !== MarkdownNodeKind.Heading || !SiteDocsSearchIndex.SECTION_LEVELS.has(node.value)) {
        if (node.kind !== MarkdownNodeKind.Heading || node.value !== SiteDocsSearchIndex.TITLE_LEVEL)
          text += SiteDocsSearchIndex.textOf(node);
        continue;
      }
      add();
      heading = SiteDocsSearchIndex.wordsOf(node.children).trim();
      fragment = fragments.take(heading);
      text = String.empty;
    }
    add();
    return sections;
  }

  private static textOf(node: MarkdownNode): string {
    if (node.kind === MarkdownNodeKind.Image)
      return String.empty;
    if (node.kind === MarkdownNodeKind.SoftBreak || node.kind === MarkdownNodeKind.HardBreak)
      return SiteDocsSearchIndex.SPACE;
    const text = node.text + node.children.map(t => SiteDocsSearchIndex.textOf(t)).join(String.empty);
    return SiteDocsSearchIndex.BLOCKS.has(node.kind) ? `${SiteDocsSearchIndex.SPACE}${text}${SiteDocsSearchIndex.SPACE}` : text;
  }

  // A heading's words as the page's element holds them, where a line break has no text.
  private static wordsOf(nodes: readonly MarkdownNode[]): string {
    return nodes.map(t => t.kind === MarkdownNodeKind.Image || t.kind === MarkdownNodeKind.SoftBreak ? String.empty : t.text + SiteDocsSearchIndex.wordsOf(t.children)).join(String.empty);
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
