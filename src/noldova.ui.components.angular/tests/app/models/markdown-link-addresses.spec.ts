/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { MarkdownIt } from "markdown-it";

import { MarkdownLinkAddresses } from "../../../src/app/models/markdown-link-addresses";
import { LoadedMarkdownParser } from "../../fixtures/loaded-markdown-parser.fixture";

describe("MarkdownLinkAddresses", () => {
  let parser: MarkdownIt;
  const hiddenOf = (source: string): readonly string[] => MarkdownLinkAddresses.of(source, parser).map(t => source.slice(t.start, t.end));

  beforeEach(async () => {
    parser = await LoadedMarkdownParser.ofAsync();
  });

  it("finds each inline link's or image's address and title, as the parser's rules read them", () => {
    expect(hiddenOf("[a](x(1)) ![b](<c d> 'e') [f](\n  g\n  \"h\"\n)")).toEqual(["](x(1))", "](<c d> 'e')", "](\n  g\n  \"h\"\n)"]);
  });

  it("leaves what the parser doesn't take as an address: an unclosed one, a word after it that isn't a title, and an escaped bracket", () => {
    expect([hiddenOf("[a](<b"), hiddenOf("[a](b c)"), hiddenOf("[a](b"), hiddenOf("\\](b) [c](d)")]).toEqual([[], [], [], ["](d)"]]);
  });

  it("takes an address only after a label a bracket of the same paragraph opened", () => {
    expect([hiddenOf("Keep notes ](blue)"), hiddenOf("Keep \\[a](blue)"), hiddenOf("[a] (b) c](d)"), hiddenOf("[a\n\nb](c)"),
      hiddenOf("[a\n```\nx\n```\nb](c)"), hiddenOf("[[a](b)] [c](d)")]).toEqual([[], [], [], [], [], ["](b)", "](d)"]]);
  });

  it("looks for addresses only in the blocks the parser reads inline, so indented code and a label another list item opened keep theirs", () => {
    expect([hiddenOf("    Keep [label](red) here"), hiddenOf("- [first\n- second](blue)"), hiddenOf("[a](\n\nb)"), hiddenOf("`a\n\n`b [c](d)")])
      .toEqual([[], [], [], ["](d)"]]);
  });

  it("reads a table row's cells together, once", () => {
    expect(hiddenOf("| [a](b) | [c](d) |\n| - | - |\n| [e](f) | g |")).toEqual(["](b)", "](d)", "](f)"]);
  });

  it("takes each reference definition's lines, in a quote too, and leaves the label that uses it", () => {
    expect(hiddenOf("[r]: https://example.com/red\n\nblue stays [here][r]\n> [s]: https://example.com/s"))
      .toEqual(["[r]: https://example.com/red\n", "> [s]: https://example.com/s"]);
  });

  it("passes over code spans of any run, a run with no close, and fenced code until a bare fence as long that closes it", () => {
    expect(hiddenOf("``a ` [b](c) d`` [e](f) ``` [g](h)")).toEqual(["](f)", "](h)"]);
    expect(hiddenOf("~~~~md\n[a](b)\n~~~\n```\n~~~~ x\n[c](d)\n~~~~~\n[e](f)")).toEqual(["](f)"]);
    expect(hiddenOf("```\n[a](b)")).toEqual([]);
    expect(hiddenOf("`a``b` [c](d)")).toEqual(["](d)"]);
  });
});
