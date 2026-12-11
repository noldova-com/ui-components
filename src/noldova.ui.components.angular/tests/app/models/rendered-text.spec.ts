/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Resources } from "../../../src/resources";
import { CodeLinesResources } from "../../../src/app/models/code-lines.resources";
import { RenderedTextResources } from "../../../src/app/models/rendered-text.resources";
import { DomFixture } from "../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../fixtures/forced-colors.fixture";
import { RenderedTextHostFixture } from "../../fixtures/rendered-text-host.fixture";
import { RevealedTextFixture } from "../../fixtures/revealed-text.fixture";

describe("RenderedText's written text", () => {
  it("writes each text short to the part it shows, and back whole once it is shown or put back", () => {
    const { root, text } = new RenderedTextHostFixture("<p>Hello <strong>world</strong> again</p>");

    text.show(8);
    const partway = root.textContent;
    text.show(11);
    const grown = root.textContent;
    text.restore();

    expect([partway, grown, root.textContent]).toEqual(["Hello wo", "Hello world", "Hello world again"]);
  });

  it("lays out a block at the height of what it shows, so the block grows with it", () => {
    const { root, text } = new RenderedTextHostFixture("<pre><code>one\ntwo\nthree</code></pre>");
    document.body.append(root);
    try {
      const full = root.getBoundingClientRect().height;
      text.show(2);
      const partial = root.getBoundingClientRect().height;
      text.restore();

      expect([RevealedTextFixture.visible(root), partial > 0, partial < full / 2]).toEqual(["one\ntwo\nthree", true, true]);
    }
    finally {
      root.remove();
    }
  });

  it("hides no line of a code and writes the lines after the one it reaches empty, so the code grows a line at a time", () => {
    const { root, text } = new RenderedTextHostFixture(RenderedTextHostFixture.codeOf(["one\n", "two\n", "three"]));
    document.body.append(root);
    try {
      const lines = [...root.querySelectorAll<HTMLElement>(`.${CodeLinesResources.codeLineClass}`)];
      const read = (): (string | null)[] => lines.map(t => t.textContent);
      const full = root.getBoundingClientRect().height;
      text.show(2);
      const first = [lines.map(t => t.hidden), read(), root.getBoundingClientRect().height < full / 2];
      text.show(6);
      const second = [lines.map(t => t.hidden), read()];
      text.show(13);
      const third = read();
      text.show(5);
      const fourth = read();
      text.restore();

      expect(first).toEqual([[false, false, false], ["on", "", ""], true]);
      expect(second).toEqual([[false, false, false], ["one\n", "tw", ""]]);
      expect([third, fourth, read()]).toEqual([["one\n", "two\n", "three"], ["one\n", "t", ""], ["one\n", "two\n", "three"]]);
    }
    finally {
      root.remove();
    }
  });

  it("cuts a code inside its last line, and at a line's end writes the next line empty", () => {
    const { root, text } = new RenderedTextHostFixture(RenderedTextHostFixture.codeOf(["one\n", "two\n", "three"]));
    text.show(10);
    const last = RevealedTextFixture.visible(root);
    text.show(4);
    const end = RevealedTextFixture.visible(root);
    text.restore();

    expect([last, end]).toEqual(["one\ntwo\nth", "one\n"]);
  });

  it("cuts a code line its token spans hold in the span the reveal reaches, writing the spans after it empty", () => {
    const line = (...tokens: string[]): string => `<span class="${CodeLinesResources.codeLineClass}">${tokens.map(t => `<span>${t}</span>`).join(String.empty)}</span>`;
    const { root, text } = new RenderedTextHostFixture(`<pre><code>${line("con", "st a\n")}${line("b")}</code></pre>`);
    const tokens = (): (string | null)[] => [...root.querySelectorAll(`.${CodeLinesResources.codeLineClass} > span`)].map(t => t.textContent);
    text.show(5);
    const inside = tokens();
    text.show(3);
    const end = tokens();
    text.show(9);
    const whole = tokens();
    text.restore();

    expect([inside, end, whole]).toEqual([["con", "st", ""], ["con", "", ""], ["con", "st a\n", "b"]]);
  });

  it("shows a code it hid whole at once", () => {
    const { root, text } = new RenderedTextHostFixture(`<p>ab</p>${RenderedTextHostFixture.codeOf(["one\n", "two"])}`);
    const read = (): (boolean | string | null)[] => [root.querySelector("pre")?.hidden ?? null, RevealedTextFixture.visible(root)];
    text.show(2);
    const first = read();
    text.show(9);
    const second = read();
    text.restore();

    expect([first, second]).toEqual([[true, "ab"], [false, "abone\ntwo"]]);
  });

  it("shows whole a text it keeps cut through a render that changed the element holding it, once the reveal reaches its end", () => {
    const { root, text } = new RenderedTextHostFixture("<p>Hello</p>");
    const paragraph = DomFixture.one(root, "p");
    paragraph.append(" one two");
    text.restore([paragraph, DomFixture.at([...paragraph.childNodes], 1)]);
    text.show(7);
    const partway = RevealedTextFixture.visible(root);

    paragraph.append(" three");
    text.restore([paragraph, DomFixture.at([...paragraph.childNodes], 2)]);
    text.show(text.count);

    expect([partway, RevealedTextFixture.visible(root)]).toEqual(["Hello o", "Hello one two three"]);
  });

  it("leaves a text something else wrote over its cut, with no render telling it, when it puts back all it cut", () => {
    const { root, text } = new RenderedTextHostFixture("<p>Hello</p><p>world</p>");
    text.show(3);
    DomFixture.firstTextOf(DomFixture.one(root, "p")).textContent = "Help";
    text.restore();

    expect(root.textContent).toBe("Helpworld");
  });

  it("cuts the text of inline code, so its chip grows with its text", () => {
    const { root, text } = new RenderedTextHostFixture("<p>a <code nol-inline-code>bcd</code> e</p>");
    const code = (): string | null => root.querySelector("code")?.textContent ?? null;

    text.show(3);
    const partway = [code(), root.textContent];
    text.show(5);
    const whole = code();
    text.restore();

    expect([partway, whole, code(), RevealedTextFixture.visible(root)]).toEqual([["b", "a b"], "bcd", "bcd", "a bcd e"]);
  });
});

describe("RenderedText's emptiness", () => {
  it("is empty with nothing, only layout newlines, or text only in a hidden element or the code header", () => {
    const empties = ["", "\n<ul>\n</ul>\n", "<p hidden>hidden</p>", `<div class="${Resources.codeBlockHeaderClass}">typescript</div>`]
      .map(t => new RenderedTextHostFixture(t).text.isEmpty);

    expect(empties).toEqual([true, true, true, true]);
  });

  it("holds text with one character, a newline in a preformatted code block, or an image it counts whole", () => {
    const held = ["<p>a</p>", "<pre><code>\n</code></pre>", `<p><span class="${RenderedTextResources.markdownImageClass}"></span></p>`]
      .map(t => !new RenderedTextHostFixture(t).text.isEmpty);

    expect(held).toEqual([true, true, true]);
  });

  it("reads the whole text, not the part a reveal shows, as its count does", () => {
    const { text } = new RenderedTextHostFixture("<p>ab</p>");
    text.show(0);

    expect([text.isEmpty, text.count]).toEqual([false, 2]);
  });
});

for (const isForced of [false, true])
  describe(isForced ? "RenderedText in forced colors" : "RenderedText", () => {
    beforeEach(async () => {
      if (isForced)
        await ForcedColorsFixture.activateAsync();
    });

    afterEach(async () => {
      if (isForced)
        await ForcedColorsFixture.resetAsync();
    });

    it("counts the characters a reader sees, without markup, layout newlines or the code header", () => {
      const { root, text } = new RenderedTextHostFixture("<p>Hello <strong>world</strong></p>\n<ul>\n<li>one</li>\n</ul>\n"
        + "<div class=\"nol-code-block\"><div class=\"nol-code-block-header\"><span>typescript</span></div>"
        + "<pre><code><span>a</span>\nb</code></pre></div>");
      const counted = text.count;

      text.show(5);

      expect([counted, RevealedTextFixture.visible(root)]).toEqual(["Hello world".length + "one".length + "a\nb".length, "Hello\n\n"]);
    });

    it("shows the first characters and hides what comes after", () => {
      const { root, text } = new RenderedTextHostFixture("<p>Hello <strong>world</strong> again</p><p>Second</p>");

      text.show(8);
      expect(RevealedTextFixture.visible(root)).toBe("Hello wo");
      expect(root.querySelectorAll("p")[1]?.hidden).toBe(true);

      text.show(0);
      expect(RevealedTextFixture.visible(root)).toBe("");

      text.show(17);
      expect(RevealedTextFixture.visible(root)).toBe("Hello world again");
      expect(root.querySelectorAll("p")[1]?.hidden).toBe(true);

      text.show(18);
      expect(RevealedTextFixture.visible(root)).toBe("Hello world againS");
      expect(root.querySelectorAll("p")[1]?.hidden).toBe(false);
    });

    it("keeps an element hidden until its first character is reached", () => {
      const { root, text } = new RenderedTextHostFixture("<p>a<em>b</em></p>");

      text.show(1);
      expect(root.querySelector("em")?.hidden).toBe(true);

      text.show(2);
      expect(root.querySelector("em")?.hidden).toBe(false);
      expect(RevealedTextFixture.visible(root)).toBe("ab");
    });

    it("moves by whole characters", () => {
      const { root, text } = new RenderedTextHostFixture("<p>a👍🏽b́c</p>");

      text.show(2);
      expect(RevealedTextFixture.visible(root)).toBe("a👍🏽");

      text.show(3);
      expect(RevealedTextFixture.visible(root)).toBe("a👍🏽b́");
    });

    it("restores everything when all of it is shown, including trailing elements without text", () => {
      const { root, text } = new RenderedTextHostFixture("<p>one<br></p><hr><p>two</p>");

      text.show(2);
      expect(RevealedTextFixture.visible(root)).toBe("on");
      expect(root.querySelector("br")?.hidden).toBe(true);

      text.showAll();
      expect(RevealedTextFixture.visible(root)).toBe("onetwo");
      expect(Array.from(root.querySelectorAll("*")).every(t => !(t as HTMLElement).hidden)).toBe(true);
    });

    it("can move backwards and forwards again", () => {
      const { root, text } = new RenderedTextHostFixture("<p>abcdef</p>");

      text.show(5);
      text.show(2);
      expect(RevealedTextFixture.visible(root)).toBe("ab");
      text.show(4);
      expect(RevealedTextFixture.visible(root)).toBe("abcd");
    });

    it("shows a code block's header with the block and reveals its lines one by one", () => {
      const { root, text } = new RenderedTextHostFixture("<p>Intro</p>"
        + "<div class=\"nol-code-block\"><div class=\"nol-code-block-header\"><span>typescript</span></div>"
        + "<pre><code><span>let</span>\n<span>x</span>\n</code></pre></div>");
      const block = DomFixture.one(root, ".nol-code-block");

      text.show(5);
      expect(block.hidden).toBe(true);

      text.show(6);
      expect(block.hidden).toBe(false);
      expect(block.querySelector(".nol-code-block-header")?.textContent).toBe("typescript");
      expect(RevealedTextFixture.visible(DomFixture.one(block, "pre"))).toBe("l");

      text.show(9);
      expect(RevealedTextFixture.visible(DomFixture.one(block, "pre"))).toBe("let\n");
      expect(block.querySelectorAll("span")[2]?.hidden).toBe(true);

      text.showAll();
      expect(RevealedTextFixture.visible(DomFixture.one(block, "pre"))).toBe("let\nx\n");
    });

    it("counts a line break in preformatted text, and neither counts nor hides an SVG", () => {
      const { root, text } = new RenderedTextHostFixture("<p>a<svg></svg>b</p><pre><code>\n</code></pre>");

      text.show(1);

      expect([text.count, RevealedTextFixture.visible(root), root.querySelector("svg")?.hasAttribute("hidden"), root.querySelector("pre")?.hidden])
        .toEqual([3, "a", false, true]);
    });

    it("puts back what it hid after a render and counts again, keeping the texts the render left cut, and puts back all it cut once it stops", () => {
      const { root, text } = new RenderedTextHostFixture("<p>Hello <em>world</em></p><p>Again</p>");
      text.show(3);
      const before = RevealedTextFixture.visible(root);

      text.restore([]);
      const restored = [RevealedTextFixture.visible(root), [...root.querySelectorAll("p, em")].map(t => (t as HTMLElement).hidden)];
      const written = root.querySelector("em")?.firstChild as Text;
      written.data = "there";
      text.restore([written]);
      text.show(8);
      const shown = [text.count, RevealedTextFixture.visible(root)];
      text.restore();

      expect([before, restored, shown, root.textContent]).toEqual(["Hel", ["HelworldAgain", [false, false, false]], [16, "Hello th"], "Hello thereAgain"]);
    });

    it("counts again what a render changed, a text written over or an element given more children, and the elements around them", () => {
      const { root, text } = new RenderedTextHostFixture("<p>one</p><p>two</p>");
      const paragraphs = DomFixture.all(root, "p");
      const first = DomFixture.at(paragraphs, 0);
      const second = DomFixture.at(paragraphs, 1);
      const counted = text.count;
      text.show(4);

      (first.firstChild as Text).data = "uno!";
      second.append(" more");
      text.restore([first.firstChild as Text, second]);
      const recounted = text.count;
      text.show(6);

      expect([counted, recounted, RevealedTextFixture.visible(root)]).toEqual([6, 12, "uno!tw"]);
    });

    it("keeps a text something else wrote over its cut, even one that matches the cut, and leaves an element it didn't hide hidden, counting nothing in it", () => {
      const { root, text } = new RenderedTextHostFixture("<p>abcdef</p><p hidden>gh</p><p>ij</p>");
      const written = root.querySelector("p")?.firstChild as Text;
      text.show(3);

      written.data = "abc";
      text.restore([written]);
      const counted = text.count;
      text.showAll();

      expect([counted, RevealedTextFixture.visible(root), [...root.querySelectorAll("p")].map(t => t.hidden)]).toEqual([5, "abcij", [false, true, false]]);
    });

    it("counts an element a template hid once it shows again", () => {
      const { root, text } = new RenderedTextHostFixture("<p>ab</p><p hidden>cd</p>");
      const hidden = root.querySelectorAll("p")[1] as HTMLElement;
      const counted = text.count;
      text.show(2);

      hidden.hidden = false;
      text.restore([hidden]);

      expect([counted, text.count, RevealedTextFixture.visible(root)]).toEqual([2, 4, "abcd"]);
    });

    it("passes over an element marked to be skipped, counting nothing in it, never hiding it and leaving its text and what is added into it whole", () => {
      const { root, text } = new RenderedTextHostFixture(`<p>ab</p><div ${Resources.revealSkipAttribute}><span>term</span></div><p>cd</p>`);
      const skipped = root.querySelector("div");
      if (skipped === null)
        throw new Error("The skipped element isn't rendered.");
      const counted = text.count;
      text.show(1);
      const partway = [skipped.hidden, skipped.textContent, RevealedTextFixture.visible(root)];

      skipped.append(document.createElement("span"), " out");
      text.restore([skipped]);
      text.show(3);

      expect([counted, partway, text.count, skipped.hidden, skipped.textContent, RevealedTextFixture.visible(root)])
        .toEqual([4, [false, "term", "aterm"], 4, false, "term out", "abterm outc"]);
    });

    it("walks into an element past the reveal point that holds one marked to be skipped, hiding what is around it rather than the element whole", () => {
      const { root, text } = new RenderedTextHostFixture(`<p>ab</p><ul><li>cd<div ${Resources.revealSkipAttribute}>term</div><em>ef</em></li></ul>`
        + "<blockquote><p>gh</p></blockquote>");
      const counted = text.count;
      text.show(1);
      const partway = [RevealedTextFixture.visible(root), [...root.querySelectorAll<HTMLElement>("ul, li, div, em, blockquote")].map(t => t.hidden)];
      text.show(5);

      expect([counted, partway, RevealedTextFixture.visible(root)]).toEqual([8, ["aterm", [false, false, false, true, true]], "abcdterme"]);
    });

    it("counts an image as one character, shown or hidden whole, and never cuts the app's content in it", () => {
      const { root, text } = new RenderedTextHostFixture("<p>ab<span class=\"nol-markdown-image\"><span>chart</span></span>cd</p>");
      const image = DomFixture.one(root, ".nol-markdown-image");
      const counted = text.count;
      text.show(2);
      const before = [RevealedTextFixture.visible(root), image.hidden];

      text.show(3);

      expect([counted, before, RevealedTextFixture.visible(root), image.hidden]).toEqual([5, ["ab", true], "abchart", false]);
    });

    it("counts a formula as one character, shown or hidden whole, and never cuts the glyphs KaTeX drew in it", () => {
      const { root, text } = new RenderedTextHostFixture("<p>ab<span class=\"nol-markdown-math\"><span>x</span><span>2</span></span>cd</p>");
      const formula = DomFixture.one(root, ".nol-markdown-math");
      const counted = text.count;
      text.show(2);
      const before = [RevealedTextFixture.visible(root), formula.hidden];

      text.show(3);

      expect([counted, before, RevealedTextFixture.visible(root), formula.hidden]).toEqual([5, ["ab", true], "abx2", false]);
    });

    it("shows again from where a render changed the blocks it shows whole, a block put in place of one before them, a text in the last of them, or one taken away", () => {
      const { root, text } = new RenderedTextHostFixture("<p>ab</p><p>cd</p><p>ef</p>");
      const second = DomFixture.one(root, "p:nth-child(2)");
      text.show(4);
      const put = document.createElement("p");
      put.textContent = "wxyz";
      root.replaceChild(put, DomFixture.one(root, "p:first-child"));
      text.restore([put, root]);
      text.show(4);
      const replaced = RevealedTextFixture.visible(root);

      text.show(6);
      second.textContent = "CDE";
      text.restore([DomFixture.firstTextOf(second), second]);
      text.show(6);
      const changed = RevealedTextFixture.visible(root);

      text.show(7);
      put.remove();
      text.restore([root, put]);
      text.show(7);
      const removed = RevealedTextFixture.visible(root);
      text.show(2);

      expect([replaced, changed, removed, RevealedTextFixture.visible(root), text.count]).toEqual(["wxyz", "wxyzCD", "CDEef", "CD", 5]);
    });
  });
