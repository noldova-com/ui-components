/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { MarkdownNodeKind } from "../../../src/app/enums/markdown-node-kind";
import { MarkdownTree } from "../../../src/app/models/markdown-tree";
import { LoadedMarkdownParser } from "../../fixtures/loaded-markdown-parser.fixture";
import { TextScanFixture } from "../../fixtures/text-scan.fixture";

describe("MarkdownMath's reads of its text", () => {
  const { Paragraph, Text } = MarkdownNodeKind;

  it("reads a long paragraph of formulas that never close a few times per character, and leaves it as text", async () => {
    const parser = await LoadedMarkdownParser.ofAsync();
    const readOf = (source: string): readonly unknown[] => {
      let kinds: readonly MarkdownNodeKind[] = [];
      const read = TextScanFixture.scannedBy(() => {
        kinds = [...new Set(MarkdownTree.of(parser.parse(source, {})).flatMap(t => [t.kind, ...t.children.map(child => child.kind)]))];
      });
      return [read / source.length < 4, kinds];
    };
    const plain = [true, [Paragraph, Text]];

    expect(["\\(".repeat(2_000), "\\[a ".repeat(1_000), "$a ".repeat(1_200)].map(readOf)).toEqual([plain, plain, plain]);
    expect(["\\(".repeat(100_000), "$a ".repeat(60_000)].map(readOf)).toEqual([plain, plain]);
  });
});
