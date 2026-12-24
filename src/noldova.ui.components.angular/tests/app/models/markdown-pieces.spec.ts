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

  it("doesn't take the short frames of small pieces between large blocks as a reason for larger ones", () => {
    const large = MarkdownNode.code("line\n".repeat(1_500), null);
    const mixed = [...Array.from({ length: 6 }, () => [paragraph, large]).flat(), ...paragraphs(500)];
    const times = Array.from({ length: 12 }, (_, index) => index % 2 === 0 ? 1 : 150);

    expect(lengthsOf(mixed, times)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 112, 212, 312, 412, 512]);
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

  it("goes on with pieces as large as the last one for a text that grew, and with the first size for one that was replaced", () => {
    const second = MarkdownPieces.first(paragraphs(1_000), "text", null).next(25);

    expect([second, ...["text and more", "other"].map(t => MarkdownPieces.first(paragraphs(1_200), t, second).next(50))].map(t => t.shown.length)).toEqual([300, 500, 200]);
  });

  it("shows the last blocks first when it starts from the end, and adds whole runs of 100 above them until all of them show", () => {
    const nodes = paragraphs(450);
    const starts: number[] = [];
    let pieces = MarkdownPieces.last(nodes, "text", null);
    starts.push(pieces.start);
    while (!pieces.isWhole) {
      pieces = pieces.next(50);
      starts.push(pieces.start);
    }

    expect([starts, pieces.shown === nodes]).toEqual([[300, 200, 100, 0], true]);
  });

  it("counts the code blocks above the part it shows, also those inside lists and quotes", () => {
    const code = MarkdownNode.code("line", null);
    const nodes = [code, MarkdownNode.of(MarkdownNodeKind.BulletList, [paragraph, code]), ...paragraphs(300), code];

    expect([MarkdownPieces.last(nodes, "text", null).codeBlocksAbove, MarkdownPieces.whole(nodes, "text").codeBlocksAbove]).toEqual([2, 0]);
  });

  it("starts at the end after an empty text and after the same text shown plain, and stays whole after a whole one that grew", () => {
    const plain = MarkdownPieces.last([MarkdownNode.textOf(MarkdownNodeKind.Plain, "text")], "text", null);
    const previous = [MarkdownPieces.last([], String.empty, null), plain, MarkdownPieces.last(paragraphs(20), "text", null)];

    expect(previous.map(t => MarkdownPieces.last(paragraphs(450), "text", t).start)).toEqual([300, 300, 0]);
  });

  it("keeps what shows of a text drawn from its end that grew, and starts over at the end of one that was replaced", () => {
    const second = MarkdownPieces.last(paragraphs(1_000), "text", null).next(50);

    expect([second, ...["text and more", "other"].map(t => MarkdownPieces.last(paragraphs(1_200), t, second))].map(t => t.start)).toEqual([800, 800, 1_100]);
  });
});
