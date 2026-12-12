/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { MarkdownRangesResources } from "./markdown-ranges.resources.js";
import { MarkdownSourceWord } from "./markdown-source-word.js";
import { TextSpan } from "./text-span.js";

// The text an element shows, read from its text nodes in order, and the ranges of the spans of that text a document marks: a range
// never crosses a text node, so a span that does is one range per node it touches.
export class MarkdownRanges {
  private readonly pieces: readonly (readonly [Text, number])[];

  public readonly text: string;

  public constructor(root: Node) {
    const pieces: (readonly [Text, number])[] = [];
    let text = String.empty;
    for (const node of MarkdownRanges.textsOf(root)) {
      pieces.push([node, text.length]);
      text += node.data;
    }
    this.pieces = pieces;
    this.text = text;
  }

  public ofSpans(spans: readonly TextSpan[]): readonly StaticRange[] {
    return spans.flatMap(t => this.rangesOf(t));
  }

  // The spans of a Markdown source where the drawn text shows them. The link addresses the text doesn't show are left out of the source,
  // and its other words and signs are matched to the drawn text's in order, each drawn one to the next equal one of the source a few words
  // on at most, so the Markdown marks are passed over, and a drawn word is marked when the source word it matches lies in a span. Marked words with only
  // spaces between them are marked as one.
  public ofSourceSpans(source: string, spans: readonly TextSpan[]): readonly StaticRange[] {
    if (spans.length === 0)
      return [];
    const addresses = [...source.matchAll(MarkdownRangesResources.markdownLinkDestinationPattern)]
      .map(t => new TextSpan(t.index, t.index + t[0].length));
    const sourceWords = [...source.matchAll(MarkdownRangesResources.markdownWordPattern)]
      .filter(t => !addresses.some(a => a.start <= t.index && t.index < a.end));
    const marked: TextSpan[] = [];
    let next = 0;
    for (const word of this.text.matchAll(MarkdownRangesResources.markdownWordPattern)) {
      const found = MarkdownRanges.findWord(sourceWords, word[0], next);
      if (Object.isNull(found))
        continue;
      next = found.index + 1;
      const start = found.start;
      const end = start + word[0].length;
      if (!spans.some(t => t.start < end && t.end > start))
        continue;
      const last = marked.at(-1);
      if (!Object.isUndefined(last) && this.text.slice(last.end, word.index).trim().length === 0)
        marked[marked.length - 1] = new TextSpan(last.start, word.index + word[0].length);
      else
        marked.push(new TextSpan(word.index, word.index + word[0].length));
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

  private static findWord(words: readonly RegExpExecArray[], word: string, from: number): MarkdownSourceWord | null {
    for (const [offset, candidate] of words.slice(from, from + MarkdownRangesResources.markdownWordLookahead).entries())
      if (candidate[0] === word)
        return new MarkdownSourceWord(from + offset, candidate.index);
    return null;
  }

  private static *textsOf(node: Node): Generator<Text> {
    for (const child of node.childNodes)
      if (child instanceof Text)
        yield child;
      else
        yield* MarkdownRanges.textsOf(child);
  }
}
