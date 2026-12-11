/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { MarkdownRanges } from "../../../src/app/models/markdown-ranges";
import { TextSpan } from "../../../src/app/models/text-span";

describe("MarkdownRanges", () => {
  const rootOf = (html: string): HTMLElement => {
    const root = document.createElement("div");
    root.innerHTML = html;
    return root;
  };
  const textsOf = (ranges: readonly StaticRange[]): readonly string[] =>
    ranges.map(t => String(t.startContainer.textContent).slice(t.startOffset, t.endOffset));

  it("reads the text of every text node in order, through nested elements and past comments", () => {
    expect(new MarkdownRanges(rootOf("<p>Keep <strong>notes</strong><!-- x --> there.</p><ul><li>One</li></ul>")).text).toBe("Keep notes there.One");
  });

  it("gives one range per text node a span touches, and none for a span outside the text", () => {
    const ranges = new MarkdownRanges(rootOf("<span>ab</span><span>cd</span><span>ef</span>"));

    expect(textsOf(ranges.ofSpans([new TextSpan(1, 5)]))).toEqual(["b", "cd", "e"]);
    expect(textsOf(ranges.ofSpans([new TextSpan(2, 4), new TextSpan(0, 1)]))).toEqual(["cd", "a"]);
    expect(ranges.ofSpans([new TextSpan(6, 9)])).toEqual([]);
  });

  it("finds words in order, each after the last one found, and skips a word the text doesn't show", () => {
    const ranges = new MarkdownRanges(rootOf("<p>keep notes, keep probes</p>"));

    const found = ranges.ofWords(["keep", "probes", "missing", "keep"]);

    expect(textsOf(found)).toEqual(["keep", "probes"]);
    expect(found.map(t => t.startOffset)).toEqual([0, 17]);
  });

  it("finds every place of each variable once, braces included, however often it is named", () => {
    const ranges = new MarkdownRanges(rootOf("<p>{a} and <code>{b}</code>, {a} again, {c d}</p>"));

    expect(textsOf(ranges.ofVariables(["a", "b", "a", "c d", "e"]))).toEqual(["{a}", "{a}", "{b}", "{c d}"]);
  });

  it("splits a source's spans into words at spaces, without the Markdown marks at their ends", () => {
    const source = "Keep **bold notes** and `code` here - [a link](x)";

    expect(MarkdownRanges.wordsOf(source, [new TextSpan(5, 19), new TextSpan(24, 30), new TextSpan(36, 37), new TextSpan(38, 50)]))
      .toEqual(["bold", "notes", "code", "a", "link](x"]);
  });
});
