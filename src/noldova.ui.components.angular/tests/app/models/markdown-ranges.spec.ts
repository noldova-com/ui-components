/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import MarkdownRenderer from "markdown-it";
import type { MarkdownIt } from "markdown-it";

import { MarkdownRanges } from "../../../src/app/models/markdown-ranges";
import { TextSpan } from "../../../src/app/models/text-span";
import { LoadedMarkdownParser } from "../../fixtures/loaded-markdown-parser.fixture";

describe("MarkdownRanges", () => {
  const rootOf = (html: string): HTMLElement => {
    const root = document.createElement("div");
    root.innerHTML = html;
    return root;
  };
  let parser: MarkdownIt;
  const marksOf = (ranges: MarkdownRanges, source: string, spans: readonly TextSpan[]): readonly StaticRange[] => ranges.ofSourceSpans(source, spans, parser);
  const textsOf = (ranges: readonly StaticRange[]): readonly string[] =>
    ranges.map(t => String(t.startContainer.textContent).slice(t.startOffset, t.endOffset));

  beforeEach(async () => {
    parser = await LoadedMarkdownParser.ofAsync();
  });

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

    const found = marksOf(ranges, source, [new TextSpan(source.lastIndexOf("blue"), source.length)]);

    expect([textsOf(found), found.map(t => t.startOffset)]).toEqual([["blue"], [15]]);
  });

  it("matches whole words, so a changed word inside a longer one marks nothing there", () => {
    const source = "a pineapple and apple";
    const ranges = new MarkdownRanges(rootOf("<p>a pineapple and apple</p>"));

    const found = marksOf(ranges, source, [new TextSpan(source.lastIndexOf("apple"), source.length)]);

    expect([textsOf(found), found.map(t => t.startOffset)]).toEqual([["apple"], [16]]);
  });

  it("passes over Markdown marks and the link addresses the text doesn't show, and marks changed words with spaces between as one", () => {
    const source = "Keep **bold notes** and [a link](https://x.example/blue) blue";
    const ranges = new MarkdownRanges(rootOf("<p>Keep <strong>bold notes</strong> and <a>a link</a> blue</p>"));
    const address = source.indexOf("blue");

    expect(textsOf(marksOf(ranges, source, [new TextSpan(address, address + 4)]))).toEqual([]);
    expect(textsOf(marksOf(ranges, source, [new TextSpan(source.indexOf("bold"), source.indexOf("notes") + 5)]))).toEqual(["bold notes"]);
    expect(textsOf(marksOf(ranges, source, [new TextSpan(source.lastIndexOf("blue"), source.length)]))).toEqual(["blue"]);
    expect(marksOf(ranges, source, [])).toEqual([]);
  });

  it("marks words across elements with the spaces between them, and keeps apart words a drawn sign the source lacks parts", () => {
    const source = "Keep notes and probes there";
    const ranges = new MarkdownRanges(rootOf("<p>Keep <em>notes and</em> probes 1. there</p>"));

    expect(textsOf(marksOf(ranges, source, [new TextSpan(source.indexOf("and"), source.indexOf("there") + 5)])))
      .toEqual(["and", " probes", "there"]);
  });

  it("reads a line break between blocks and at each break when read with its blocks, so a changed word after a paragraph is marked", () => {
    const source = "Keep notes\n\nblue\nnow";
    const ranges = new MarkdownRanges(rootOf("<p>Keep notes</p><p>blue<br>now</p>"), true);

    expect([ranges.text, new MarkdownRanges(rootOf("<p>a</p><p>b</p>")).text]).toEqual(["Keep notes\nblue\nnow", "ab"]);
    expect(textsOf(marksOf(ranges, source, [new TextSpan(source.indexOf("blue"), source.indexOf("blue") + 4)]))).toEqual(["blue"]);
  });

  it("passes over a link address with balanced parentheses, in angle brackets or with a title, as the parser reads it", () => {
    const source = "[link](https://example.org/blue(v1)) and [more](<a blue> \"blue\") blue";
    const ranges = new MarkdownRanges(rootOf("<p><a>link</a> and <a>more</a> blue</p>"), true);
    const last = source.lastIndexOf("blue");

    expect([textsOf(marksOf(ranges, source, [new TextSpan(source.indexOf("blue"), source.indexOf("blue") + 4)])),
      textsOf(marksOf(ranges, source, [new TextSpan(source.indexOf("a blue") + 2, source.indexOf("a blue") + 6)])),
      textsOf(marksOf(ranges, source, [new TextSpan(last, last + 4)]))]).toEqual([[], [], ["blue"]]);
  });

  it("keeps a closing bracket and an address no label opened, as the real preview shows them written", () => {
    const stray = "Keep notes ](blue)";
    const escaped = "Keep \\[a](blue)";
    const strayRanges = new MarkdownRanges(rootOf(new MarkdownRenderer().render(stray)), true);
    const escapedRanges = new MarkdownRanges(rootOf(new MarkdownRenderer().render(escaped)), true);

    expect([strayRanges.text.trim(), escapedRanges.text.trim()]).toEqual(["Keep notes ](blue)", "Keep [a](blue)"]);
    expect([textsOf(marksOf(strayRanges, stray, [new TextSpan(stray.indexOf("blue"), stray.indexOf("blue") + 4)])),
      textsOf(marksOf(escapedRanges, escaped, [new TextSpan(escaped.indexOf("blue"), escaped.indexOf("blue") + 4)]))]).toEqual([["blue"], ["blue"]]);
  });

  it("marks a changed word the real preview draws against the next word, in the element that draws it", () => {
    const source = "Keep the **blue**berry label";
    const ranges = new MarkdownRanges(rootOf(new MarkdownRenderer().render(source)), true);

    const found = marksOf(ranges, source, [new TextSpan(source.indexOf("blue"), source.indexOf("blue") + 4)]);
    const after = marksOf(ranges, source, [new TextSpan(source.indexOf("berry"), source.indexOf("berry") + 5)]);

    expect(ranges.text.trim()).toBe("Keep the blueberry label");
    expect([textsOf(found), textsOf(after)]).toEqual([["blue"], ["berry"]]);
    expect([found[0]?.startContainer.parentElement?.nodeName, after[0]?.startContainer.parentElement?.nodeName]).toEqual(["STRONG", "P"]);
  });

  it("marks a changed link address the real preview shows as written in indented code or after a label another list item opened", () => {
    const code = "    Keep [label](blue) here";
    const items = "- [first\n- second](blue)";
    const codeRanges = new MarkdownRanges(rootOf(new MarkdownRenderer().render(code)), true);
    const itemRanges = new MarkdownRanges(rootOf(new MarkdownRenderer().render(items)), true);

    expect([textsOf(marksOf(codeRanges, code, [new TextSpan(code.indexOf("blue"), code.indexOf("blue") + 4)])),
      textsOf(marksOf(itemRanges, items, [new TextSpan(items.indexOf("blue"), items.indexOf("blue") + 4)]))]).toEqual([["blue"], ["blue"]]);
  });

  it("leaves the shown words unmarked when only a reference definition the preview hides changed", () => {
    const source = "[r]: https://example.com/blue\n\nblue stays [here][r]";
    const ranges = new MarkdownRanges(rootOf(new MarkdownRenderer().render(source)), true);

    expect(ranges.text.trim()).toBe("blue stays here");
    expect(textsOf(marksOf(ranges, source, [new TextSpan(source.indexOf("blue"), source.indexOf("blue") + 4)]))).toEqual([]);
  });

  it("keeps what looks like a link inside code, fenced code or after a backslash, since the preview shows it as written", () => {
    const source = "Use `[a](blue)` and \\[b\\](blue) here\n\n```md\n[c](blue)\n```\n\nblue";
    const ranges = new MarkdownRanges(rootOf("<p>Use <code>[a](blue)</code> and [b](blue) here</p><pre><code>[c](blue)\n</code></pre><p>blue</p>"), true);
    const at = (from: number): TextSpan => new TextSpan(source.indexOf("blue", from), source.indexOf("blue", from) + 4);

    expect([textsOf(marksOf(ranges, source, [at(0)])), textsOf(marksOf(ranges, source, [at(source.indexOf("[b"))])),
      textsOf(marksOf(ranges, source, [at(source.indexOf("[c"))])), textsOf(marksOf(ranges, source, [at(source.lastIndexOf("blue"))]))])
      .toEqual([["blue"], ["blue"], ["blue"], ["blue"]]);
  });

  it("finds every place of each variable once, braces included, however often it is named", () => {
    const ranges = new MarkdownRanges(rootOf("<p>{a} and <code>{b}</code>, {a} again, {c d}</p>"));

    expect(textsOf(ranges.ofVariables(["a", "b", "a", "c d", "e"]))).toEqual(["{a}", "{a}", "{b}", "{c d}"]);
  });
});
