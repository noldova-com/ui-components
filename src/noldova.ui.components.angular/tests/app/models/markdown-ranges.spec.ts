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

  it("marks the drawn place of a changed word the text repeats, not its first place", () => {
    const source = "Keep blue then blue";
    const ranges = new MarkdownRanges(rootOf("<p>Keep blue then blue</p>"));

    const found = ranges.ofSourceSpans(source, [new TextSpan(source.lastIndexOf("blue"), source.length)]);

    expect([textsOf(found), found.map(t => t.startOffset)]).toEqual([["blue"], [15]]);
  });

  it("matches whole words, so a changed word inside a longer one marks nothing there", () => {
    const source = "a pineapple and apple";
    const ranges = new MarkdownRanges(rootOf("<p>a pineapple and apple</p>"));

    const found = ranges.ofSourceSpans(source, [new TextSpan(source.lastIndexOf("apple"), source.length)]);

    expect([textsOf(found), found.map(t => t.startOffset)]).toEqual([["apple"], [16]]);
  });

  it("passes over Markdown marks and the link addresses the text doesn't show, and marks changed words with spaces between as one", () => {
    const source = "Keep **bold notes** and [a link](https://x.example/blue) blue";
    const ranges = new MarkdownRanges(rootOf("<p>Keep <strong>bold notes</strong> and <a>a link</a> blue</p>"));
    const address = source.indexOf("blue");

    expect(textsOf(ranges.ofSourceSpans(source, [new TextSpan(address, address + 4)]))).toEqual([]);
    expect(textsOf(ranges.ofSourceSpans(source, [new TextSpan(source.indexOf("bold"), source.indexOf("notes") + 5)]))).toEqual(["bold notes"]);
    expect(textsOf(ranges.ofSourceSpans(source, [new TextSpan(source.lastIndexOf("blue"), source.length)]))).toEqual(["blue"]);
    expect(ranges.ofSourceSpans(source, [])).toEqual([]);
  });

  it("marks words across elements with the spaces between them, and keeps apart words a drawn sign the source lacks parts", () => {
    const source = "Keep notes and probes there";
    const ranges = new MarkdownRanges(rootOf("<p>Keep <em>notes and</em> probes 1. there</p>"));

    expect(textsOf(ranges.ofSourceSpans(source, [new TextSpan(source.indexOf("and"), source.indexOf("there") + 5)])))
      .toEqual(["and", " probes", "there"]);
  });

  it("finds every place of each variable once, braces included, however often it is named", () => {
    const ranges = new MarkdownRanges(rootOf("<p>{a} and <code>{b}</code>, {a} again, {c d}</p>"));

    expect(textsOf(ranges.ofVariables(["a", "b", "a", "c d", "e"]))).toEqual(["{a}", "{a}", "{b}", "{c d}"]);
  });
});
