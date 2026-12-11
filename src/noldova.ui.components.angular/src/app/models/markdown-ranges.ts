/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { MarkdownRangesResources } from "./markdown-ranges.resources.js";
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

  // Each word of each span of a Markdown source, without the Markdown marks at its ends: what the drawn text shows of the spans.
  public static wordsOf(source: string, spans: readonly TextSpan[]): readonly string[] {
    return spans.flatMap(t => source.slice(t.start, t.end).split(MarkdownRangesResources.markdownSpacePattern))
      .map(t => t.replace(MarkdownRangesResources.markdownEndMarksPattern, String.empty))
      .filter(t => t.length > 0);
  }

  public ofSpans(spans: readonly TextSpan[]): readonly StaticRange[] {
    return spans.flatMap(t => this.rangesOf(t));
  }

  // The words found in the text in order, each after the last one found, so a word the text repeats marks the place that changed;
  // a word the text doesn't show, such as a link's address, is skipped.
  public ofWords(words: readonly string[]): readonly StaticRange[] {
    const spans: TextSpan[] = [];
    let from = 0;
    for (const word of words) {
      const start = this.text.indexOf(word, from);
      if (start < 0)
        continue;
      spans.push(new TextSpan(start, start + word.length));
      from = start + word.length;
    }
    return this.ofSpans(spans);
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

  private static *textsOf(node: Node): Generator<Text> {
    for (const child of node.childNodes)
      if (child instanceof Text)
        yield child;
      else
        yield* MarkdownRanges.textsOf(child);
  }
}
