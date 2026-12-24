/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { MarkdownNodeKind } from "../../../src/app/enums/markdown-node-kind";
import { MarkdownNode } from "../../../src/app/models/markdown.node";
import { MarkdownPieces } from "../../../src/app/models/markdown-pieces";

describe("MarkdownPieces", () => {
  const words = MarkdownNode.textOf(MarkdownNodeKind.Text, "words");
  const paragraph = MarkdownNode.of(MarkdownNodeKind.Paragraph, [words, words, words]);
  const paragraphs = (count: number): MarkdownNode[] => Array.from({ length: count }, () => paragraph);

  function lengthsOf(nodes: readonly MarkdownNode[], times: readonly number[] = []): number[] {
    const lengths: number[] = [];
    let pieces = MarkdownPieces.first(nodes, "text", null);
    lengths.push(pieces.shown.length);
    while (!pieces.isWhole) {
      pieces = pieces.next(times[lengths.length - 1] ?? 50);
      lengths.push(pieces.shown.length);
    }
    return lengths;
  }

  it("shows blocks of 400 nodes in all, their children counted, and as many more with each next piece, until all of them show", () => {
    expect([lengthsOf(paragraphs(250)), lengthsOf(paragraphs(100)), lengthsOf([])]).toEqual([[100, 200, 250], [100], [0]]);
  });

  it("makes the next piece up to twice as large while the last one took less than 50 ms, and never smaller", () => {
    expect([
      lengthsOf(paragraphs(1_500), [0, 10, 25]),
      lengthsOf(paragraphs(600), [40, 40]),
      lengthsOf(paragraphs(1_000), [25, 500, Number.POSITIVE_INFINITY])
    ]).toEqual([[100, 300, 700, 1_500], [100, 225, 381, 537, 600], [100, 300, 500, 700, 900, 1_000]]);
  });

  it("puts a block larger than a piece into one of its own, whole, be it large by its children, its lines of code or its text", () => {
    const large = [
      MarkdownNode.of(MarkdownNodeKind.BulletList, paragraphs(500)),
      MarkdownNode.code("line\n".repeat(1_000), null),
      MarkdownNode.textOf(MarkdownNodeKind.Plain, "x".repeat(100_000))
    ];

    expect(large.map(t => lengthsOf([paragraph, t, paragraph]))).toEqual([[1, 2, 3], [1, 2, 3], [1, 2, 3]]);
  });

  it("gives the very nodes it was made of once they all show, and only then", () => {
    const nodes = paragraphs(150);
    const first = MarkdownPieces.first(nodes, "text", null);

    expect([first.isWhole, first.shown === nodes, first.next(50).isWhole, first.next(50).shown === nodes, MarkdownPieces.whole(nodes, "text").shown === nodes]).toEqual([false, false, true, true, true]);
  });

  it("keeps what shows for a text that grew, and starts over for one that was replaced", () => {
    const second = MarkdownPieces.first(paragraphs(350), "text", null).next(50);

    expect([MarkdownPieces.first(paragraphs(400), "text and more", second).shown.length, MarkdownPieces.first(paragraphs(400), "other", second).shown.length]).toEqual([200, 100]);
  });
});
