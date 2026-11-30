/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { Signal } from "@angular/core";
import type { MarkdownIt } from "markdown-it";

import type { ILinkReferenceSource } from "../../../src/app/interfaces/i-link-reference-source";
import type { LinkReference } from "../../../src/app/models/link-reference";
import { LinkReferenceMatch } from "../../../src/app/models/link-reference-match";
import { MarkdownTextReferences } from "../../../src/app/models/markdown-text-references";
import { MarkdownTextReferencesResources } from "../../../src/app/models/markdown-text-references.resources";
import { MarkdownTree } from "../../../src/app/models/markdown-tree";
import { Resources } from "../../../src/resources";
import { LoadedMarkdownParser } from "../../fixtures/loaded-markdown-parser.fixture";
import { TextScanFixture } from "../../fixtures/text-scan.fixture";

class TestTextReferences implements ILinkReferenceSource {
  public readonly asked: string[] = [];

  public find(): Signal<LinkReference | null> | null {
    return null;
  }

  public findText(text: string): readonly LinkReferenceMatch[] {
    this.asked.push(text);
    return [...text.matchAll(/(?:([\w.-]+\/[\w.-]+))?#(\d+)/gu)]
      .map(t => new LinkReferenceMatch(t.index, t[0].length, `https://code.example/${t[1] ?? "example/app"}/issues/${t[2]}`));
  }
}

describe("MarkdownTextReferences' reads of its text", () => {
  let parser: MarkdownIt;

  beforeEach(async () => {
    parser = await LoadedMarkdownParser.ofAsync();
  });

  const treeOf = (source: string, references: ILinkReferenceSource): unknown =>
    MarkdownTree.of(parser.parse(source, { [Resources.markdownTextReferencesKey]: MarkdownTextReferences.of(references) }));
  const paragraphOf = (unit: string, length: number): string => `a ${unit.repeat(Math.floor(length / unit.length))}`;
  const readPerCharacterOf = (source: string, references: TestTextReferences): number => TextScanFixture.scannedBy(() => treeOf(source, references)) / source.length;
  const searchesIn = (source: string): readonly string[] => TextScanFixture.searchesOver(source.length / 2, TextScanFixture.patternsOf(MarkdownTextReferencesResources),
    () => treeOf(source, new TestTextReferences()));

  for (const unit of ["<?", "<!--", "<!a"])
    it(`reads a paragraph of unclosed ${unit} a few times per character, searches it only where a tag starts, and asks about all of it`, () => {
      const references = new TestTextReferences();
      const source = paragraphOf(unit, 100_000);

      expect([readPerCharacterOf(source, references) < 4, searchesIn(source), [...new Set(references.asked)]]).toEqual([true, [], [source]]);
    });

  it("reads a paragraph of opening tags and unmatched closing tags a few times per character, and searches it only where a tag starts", () => {
    const source = `${paragraphOf("<a>", 50_000)} ${paragraphOf("</b>", 50_000)}`;

    expect([readPerCharacterOf(source, new TestTextReferences()) < 4, searchesIn(source)]).toEqual([true, []]);
  });
});
