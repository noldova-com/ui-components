/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { MarkdownIt } from "markdown-it";

import "@noldova/context.core";

import { DomType } from "./dom-type.js";
import { MarkdownLinkAddresses } from "./markdown-link-addresses.js";
import { MarkdownRangesResources } from "./markdown-ranges.resources.js";
import { MarkdownSourceWord } from "./markdown-source-word.js";
import { TextSpan } from "./text-span.js";

// The text an element shows, read from its text nodes in order, and the ranges of the spans of that text a document marks: a range
// never crosses a text node, so a span that does is one range per node it touches. Read with its blocks, as a preview is, the text has a line
// break between blocks and at each <br>, which no node holds, so the words of two paragraphs never run together.
export class MarkdownRanges {
  private readonly pieces: (readonly [Text, number])[] = [];
  private readonly blocks: boolean;
  private shown: string = String.empty;
  private isBreakDue: boolean = false;

  public constructor(root: Node, blocks: boolean = false) {
    this.blocks = blocks;
    this.read(root);
  }

  public get text(): string {
    return this.shown;
  }

  public ofSpans(spans: readonly TextSpan[]): readonly StaticRange[] {
    return spans.flatMap(t => this.rangesOf(t));
  }

  // The spans of a Markdown source where the drawn text shows them. The link addresses and reference definitions the text doesn't show, as
  // the parser finds them, are left out of the source, and its other words and signs are matched to the drawn text's in order, each drawn
  // one to the next equal one of the source a few words on at most, so the Markdown marks are passed over, and a drawn word is marked when
  // the source word it matches lies in a span. Drawn words are read within each text node, so `**blue**berry`, drawn as blueberry, is the
  // source's blue and berry. Marked words with only spaces between them are marked as one.
  public ofSourceSpans(source: string, spans: readonly TextSpan[], parser: MarkdownIt): readonly StaticRange[] {
    if (spans.length === 0)
      return [];
    const addresses = MarkdownLinkAddresses.of(source, parser);
    const sourceWords = [...source.matchAll(MarkdownRangesResources.markdownWordPattern)]
      .filter(t => !addresses.some(a => a.start <= t.index && t.index < a.end));
    const marked: TextSpan[] = [];
    let next = 0;
    for (const [node, offset] of this.pieces)
      for (const word of node.data.matchAll(MarkdownRangesResources.markdownWordPattern)) {
        const found = MarkdownRanges.findWord(sourceWords, word[0], next);
        if (Object.isNull(found))
          continue;
        next = found.index + 1;
        const start = found.start;
        const end = start + word[0].length;
        if (!spans.some(t => t.start < end && t.end > start))
          continue;
        const shown = offset + word.index;
        const last = marked.at(-1);
        if (!Object.isUndefined(last) && this.text.slice(last.end, shown).trim().length === 0)
          marked[marked.length - 1] = new TextSpan(last.start, shown + word[0].length);
        else
          marked.push(new TextSpan(shown, shown + word[0].length));
      }
    return this.ofSpans(marked);
  }

  public ofVariables(names: readonly string[]): readonly StaticRange[] {
    const spans: TextSpan[] = [];
    for (const name of new Set(names)) {
      const token = `${MarkdownRangesResources.variableOpen}${name}${MarkdownRangesResources.variableClose}`;
      for (let start = this.text.indexOf(token); start >= 0; start = this.text.indexOf(token, start + token.length))
        spans.push(new TextSpan(start, start + token.length));
    }
    return this.ofSpans(spans);
  }

  private rangesOf(span: TextSpan): readonly StaticRange[] {
    const ranges: StaticRange[] = [];
    for (const [node, start] of this.pieces) {
      const end = start + node.length;
      if (start >= span.end)
        break;
      if (end > span.start)
        ranges.push(new StaticRange({
          startContainer: node, startOffset: Math.max(span.start, start) - start, endContainer: node, endOffset: Math.min(span.end, end) - start
        }));
    }
    return ranges;
  }

  // A block's edges and a <br> put a line break before the next text, never at the start or the end, and never two in a row.
  private read(node: Node): void {
    for (const child of node.childNodes)
      if (DomType.is(child, Text)) {
        if (this.isBreakDue && this.shown.length > 0 && !this.shown.endsWith(MarkdownRangesResources.markdownBlockBreak))
          this.shown += MarkdownRangesResources.markdownBlockBreak;
        this.isBreakDue = false;
        this.pieces.push([child, this.shown.length]);
        this.shown += child.data;
      }
      else {
        const block = this.blocks && MarkdownRangesResources.markdownBlockTags.has(child.nodeName);
        this.isBreakDue ||= block;
        this.read(child);
        this.isBreakDue ||= block;
      }
  }

  private static findWord(words: readonly RegExpExecArray[], word: string, from: number): MarkdownSourceWord | null {
    for (const [offset, candidate] of words.slice(from, from + MarkdownRangesResources.markdownWordLookahead).entries())
      if (candidate[0] === word)
        return new MarkdownSourceWord(from + offset, candidate.index);
    return null;
  }
}
