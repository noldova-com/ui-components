/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { MarkdownViewComponent } from "../../../src/app/components/markdown-view/markdown-view.component";
import { MarkdownSelection } from "../../../src/app/models/markdown-selection";
import { MarkdownMathRenderer } from "../../../src/app/services/markdown-math.renderer";
import { provideMarkdown } from "../../../src/app/services/provide-markdown";
import { LoadedMarkdownParser } from "../../fixtures/loaded-markdown-parser.fixture";

class RoundTrip {
  public readonly name: string;
  public readonly source: string;
  public readonly hasFileLinks: boolean;

  public constructor(name: string, source: string, hasFileLinks: boolean = false) {
    this.name = name;
    this.source = source;
    this.hasFileLinks = hasFileLinks;
  }
}

class Misread {
  public readonly page: string;
  public readonly read: string;
  public readonly shown: string;

  public constructor(page: string, read: string, shown: string) {
    this.page = page;
    this.read = read;
    this.shown = shown;
  }
}

describe("MarkdownSelection", () => {
  let page: HTMLElement;
  const showHtml = (html: string): void => {
    page.innerHTML = `<div class="nol-markdown-blocks">${html}</div>`;
  };
  const showAsync = async (source: string, hasFileLinks: boolean = false): Promise<void> => {
    TestBed.configureTestingModule({ providers: [provideMarkdown()] });
    await LoadedMarkdownParser.ofAsync();
    await TestBed.inject(MarkdownMathRenderer).loadAsync();
    const fixture: ComponentFixture<MarkdownViewComponent> = TestBed.createComponent(MarkdownViewComponent);
    fixture.componentRef.setInput("text", source);
    fixture.componentRef.setInput("fileLinks", hasFileLinks);
    page.append(fixture.nativeElement);
    await fixture.whenStable();
  };
  const textWith = (words: string): Text => {
    const texts = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
    while (texts.nextNode())
      if (texts.currentNode instanceof Text && texts.currentNode.data.includes(words))
        return texts.currentNode;
    throw new Error(`The page has no text ${words}.`);
  };
  const readAll = (): string => {
    const range = document.createRange();
    range.selectNodeContents(page);
    return MarkdownSelection.textOf(range);
  };
  const readFrom = (first: string, last: string = first): string => {
    const [start, end] = [textWith(first), textWith(last)];
    const range = document.createRange();
    range.setStart(start, start.data.indexOf(first));
    range.setEnd(end, end.data.indexOf(last) + last.length);
    return MarkdownSelection.textOf(range);
  };

  beforeEach(() => {
    page = document.body.appendChild(document.createElement("div"));
  });

  afterEach(() => page.remove());

  it.each([
    new RoundTrip("headings and paragraphs", "# Title\n\nSome text.\n\n### Part\n\nMore text."),
    new RoundTrip("text in bold, italic and struck, and inline code", "Some **bold**, *italic*, ~~struck~~ and `code` text, ***both***."),
    new RoundTrip("inline code that holds a backtick", "Type ``a`b`` or `` ` ``."),
    new RoundTrip("links and bare addresses", "See [the page](https://example.com/a) and https://example.com/b."),
    new RoundTrip("a link whose address has a bracket", "See [the page](<https://example.com/a(b>)."),
    new RoundTrip("links whose text has brackets that pair up", "[[1]](https://example.com/a) [a [b [c]] **d [e** f]](https://example.com/b)."),
    new RoundTrip("a link whose text has brackets without a partner", "[a&#93; b](https://example.com/a) [c &#91;d](https://example.com/b) [&#93; `]` &#91;](https://example.com/c)"),
    new RoundTrip("a link whose text would hold another link", "[a &#91;b&#93;(c) [d]](https://example.com/a)"),
    new RoundTrip("a link whose text has a backslash before its brackets", "[a\\\\[b\\\\]](https://example.com/a)"),
    new RoundTrip("a link to a file at a place in a list", "[users[0]](src/a.ts)", true),
    new RoundTrip("line breaks inside a paragraph", "One\ntwo\nthree"),
    new RoundTrip("a list with a list inside", "- one\n  - inner\n  - other\n- two"),
    new RoundTrip("a list with empty lines, a list and code inside", "- one\n\n  - inner\n  - other\n\n- two\n\n  ```ts\n  let a;\n  ```"),
    new RoundTrip("an ordered list that starts at three", "3. three\n4. four"),
    new RoundTrip("an ordered list from two inside an item", "- one\n\n  2. inner"),
    new RoundTrip("tasks", "- [ ] open\n- [x] done"),
    new RoundTrip("a quote with two paragraphs and a list", "> One\n>\n> two\n>\n> - three"),
    new RoundTrip("a table with its alignments", "| a | b | c | d |\n| :--- | :---: | ---: | --- |\n| 1 | **2** | x \\| y | `z` |"),
    new RoundTrip("a code block with its language and empty lines", "```ts\nlet a;\n\nlet b;\n```"),
    new RoundTrip("a code block that holds a fence", "````\n```\na\n```\n````"),
    new RoundTrip("a rule", "One\n\n---\n\ntwo"),
    new RoundTrip("math in a line and on its own", "So $a^2$ is\n\n$$b^2$$"),
    new RoundTrip("signs that would read as marks", "\\*a\\* \\_b\\_ snake_case 2 * 3 \\`c\\` \\[d](e) \\<f> \\$g\\$ \\~\\~h\\~\\~ \\&amp;."),
    new RoundTrip("a backslash before a sign, and a bracket beside it", "C:\\\\.a &#91;d](e) [f\\\\](https://example.com/g)"),
    new RoundTrip("lines that would start a block", "\\# a\n\n\\> b\n\n\\- c\n\n1\\. d\n\n\\---\n\n# e \\#"),
    new RoundTrip("a formula over several lines, whose lines start with signs", "$$a = b\n+ c\n- d\n> 0\n1. e$$"),
    new RoundTrip("formulas after a list item's text and two in a row", "- one\n  $$a\n  + b$$\n  $$c$$\n- two\n\n$$d$$\n\n$$e$$"),
    new RoundTrip("a formula in a quote", "> One\n>\n> $$a\n> - b$$"),
    new RoundTrip("formulas a digit or a dollar stands beside", "\\(a\\)5 $b$\\(c\\) \\$\\(d\\) $e$\\(f\\)\\(g\\)."),
    new RoundTrip("formulas with a dollar or a last backslash inside", "\\(\\text{$a$}\\) \\(b\\ \\) \\[\\text{$c$}\\]."),
    new RoundTrip("links to files, also with their address as the text", "[src/a.ts](src/a.ts) [src/\\_\\_init\\_\\_.py](src/__init__.py)", true),
    new RoundTrip("web addresses that text beside them would join", "[https://example.com/a](https://example.com/a)b, x[https://example.com/c](https://example.com/c) and **[https://example.com/d](https://example.com/d)**"),
    new RoundTrip("a web address after an exclamation mark, beside text that would join it", "a\\![https://example.com/a](https://example.com/a)b"),
    new RoundTrip("a web address with signs at its end", "[https://example.com/a.](https://example.com/a.) https://example.com/__b__?c=d&e#f"),
    new RoundTrip("brackets with brackets inside, which text after them would make a link", "\\[a[b]](c) \\[d [e] f](g) [h] i")
  ])("reads $name back as they were written", async ({ source, hasFileLinks }) => {
    await showAsync(source, hasFileLinks);

    const read = readAll();
    page.replaceChildren();
    TestBed.resetTestingModule();
    await showAsync(read, hasFileLinks);

    expect([read, readAll()]).toEqual([source, source]);
  });

  it("takes no mark of the one block a selection lies in, and keeps the inline marks around it", async () => {
    await showAsync("## A long title\n\n- first item\n- second **bold words** item\n\n> A quoted line\n\n[the whole page](https://example.com/a) and `some code`");

    expect([readFrom("long"), readFrom("first"), readFrom("words"), readFrom("quoted"), readFrom("whole"), readFrom("some")])
      .toEqual(["long", "first", "**words**", "quoted", "[whole](https://example.com/a)", "`some`"]);
  });

  it("starts and ends at the selected letters across blocks, with each block's mark", async () => {
    await showAsync("# Title\n\nSome text\n\n1. one\n2. two\n3. three");

    expect([readFrom("tle", "Some"), readFrom("text", "wo"), readFrom("wo", "thr")]).toEqual(["# tle\n\nSome", "text\n\n1. one\n2. two", "2. wo\n3. thr"]);
  });

  it("reads a part of a code block as inline code on one line, and as a code block over several", async () => {
    await showAsync("```ts\nlet a = 1;\nlet b = 2;\n```");

    expect([readFrom("a = 1"), readFrom("a = 1", "let b")]).toEqual(["`a = 1`", "```ts\na = 1;\nlet b\n```"]);
  });

  it("reads one cell as text, and rows without their header under an empty one", async () => {
    await showAsync("| a | b |\n| --- | --- |\n| c1 | d1 |\n| c2 | d2 |");

    expect([readFrom("c1"), readFrom("d1", "c2")]).toEqual(["c1", "|  |  |\n| --- | --- |\n|  | d1 |\n| c2 |  |"]);
  });

  it("leaves out what can't be selected or isn't shown, and gives nothing for a selection without text", () => {
    showHtml(`<div><span style="user-select: none">icon</span><p>Kept</p><p style="display: none">gone</p><p style="visibility: hidden">unseen</p>
      <svg><text>drawn</text></svg><pre></pre><ul><li></li></ul><blockquote></blockquote><h2></h2><b> </b><a href="https://example.com/a"> </a><code></code><table><tr><td></td></tr></table><table></table><img alt="No source"></div>`);
    const nothing = document.createRange();

    expect([readAll(), readFrom("icon"), MarkdownSelection.textOf(nothing)]).toEqual(["Kept", "", ""]);
  });

  it("reads other elements than a Markdown view's: lines, kept line breaks, several texts in order, pictures and links without an address", () => {
    showHtml(`<div>One</div><div>two  <span>and   <i>three</i></span></div><p style="white-space: pre-wrap">four\n  five</p>
      <p><img alt="A chart" src="https://example.com/c.png"><img alt="Own" src="data:,"> <a>no address</a></p><h2>Head</h2><div role="heading">Level</div>
      <div style="display: contents">six <strong>seven</strong></div>`);

    expect(readAll()).toBe("One\ntwo and *three*\n\nfour\n  five\n\n![A chart](https://example.com/c.png) no address\n\n## Head\n\n## Level\n\nsix **seven**");
  });

  it("keeps a picture's description whole, whatever brackets it has, also in a link", () => {
    showHtml(`<p><img alt="[1] a] [b](c) *" src="https://example.com/c.png"> <a href="https://example.com/a">d] <img alt="e]" src="https://example.com/f.png"></a></p>`);

    expect(readAll()).toBe("![[1] a&#93; &#91;b&#93;(c) \\*](https://example.com/c.png) [d&#93; ![e&#93;](https://example.com/f.png)](https://example.com/a)");
  });

  it("gives other text than Markdown as it is shown: its signs, its lines, their indents and the empty lines between them, with no marks", () => {
    page.innerHTML = `<div>*a* <b>bold</b> <code>c</code></div><div># two</div><pre>  1. _x_\n\n    \`y\`\n</pre><p>- one</p><p style="white-space: pre-wrap">\n  $z\n\n $w </p>
      <img alt="A chart" src="https://example.com/c.png"><ul><li>[d](e)</li></ul>`;

    expect([readAll(), readFrom("x", "y"), readFrom("bold")]).toEqual(["*a* bold c\n# two\n\n  1. _x_\n\n    `y`\n\n- one\n\n  $z\n\n $w\n\n[d](e)", "x_\n\n    `y", "bold"]);
  });

  it("keeps two messages in their order with an empty line between them, and the output of a command run in one plain", () => {
    page.innerHTML = `<div class="nol-message-run-content"><div class="nol-markdown-blocks"><p>One <b>a</b></p></div></div>
      <div class="nol-message-run-content"><div class="nol-markdown-blocks"><p>two *</p></div><nol-shell-run-output style="display: block"><pre>*b*</pre></nol-shell-run-output></div>`;

    expect(readAll()).toBe("One **a**\n\ntwo \\*\n\n*b*");
  });

  it("keeps a bracket from opening math that text after it would close, and a backslash before a line's last spaces from breaking the line", () => {
    showHtml("<p>[d](e) and <code>\\]</code></p><p>a\\ <br>b</p>");

    expect(readAll()).toBe("&#91;d](e) and `\\]`\n\na\\\\\nb");
  });

  it("gives Markdown that shows the same text for any mix of signs, also across marks and lines", async () => {
    const parser = await LoadedMarkdownParser.ofAsync();
    // The kit's parser keeps a sign after a backslash as a token of its own, which markdown-it's HTML has no rule for.
    parser.renderer.rules["text_special"] = (tokens, index) => parser.utils.escapeHtml(tokens[index]?.content ?? "");
    const signs = ["*", "_", "`", "~", "$", "[", "]", "(", ")", "<", ">", "&amp;", "&lt;", "#", "-", "+", "=", "|", "!", ":", "\\", ".", "1", "x", "a", " ", " "];
    let seed = 7;
    const next = (count: number): number => {
      seed = seed * 48271 % 2147483647;
      return seed % count;
    };
    const wordsOf = (count: number): string => Array.from({ length: count }, () => signs[next(signs.length)]).join("").replaceAll("<", "&lt;");
    const shownIn = (element: Element): string => element.textContent.replace(/\s+/gu, " ").trim();
    const wrong: Misread[] = [];

    for (let round = 0; round < 1500; round++) {
      showHtml(`<p>${wordsOf(6)}<b>a${wordsOf(2)}a</b><b>a${wordsOf(1)}a</b> <i>a${wordsOf(1)}a</i><i>a${wordsOf(1)}a</i> ${wordsOf(4)}<br>${wordsOf(5)} <a href="https://example.com/a">a${wordsOf(6)}a</a></p>`);
      const read = readAll();
      const shown = document.createElement("div");
      shown.innerHTML = parser.render(read);
      if (shownIn(shown).replaceAll(" ", "") !== shownIn(page).replaceAll(" ", ""))
        wrong.push(new Misread(page.innerHTML, read, shown.innerHTML));
    }

    delete parser.renderer.rules["text_special"];
    expect(wrong.slice(0, 8)).toEqual([]);
  });

  it("reads the blocks in a heading as one line, and inline code without what can't be selected in it", () => {
    showHtml("<h2><div>One</div><div>two</div></h2><p><code>a<span style=\"user-select: none\">b</span>c</code></p>");

    expect(readAll()).toBe("## One two\n\n`ac`");
  });

  it("joins two texts side by side in the same mark, also where the second one starts with a link", async () => {
    await showAsync("_a_*b* __c__**d** _e!_*[f](https://example.com/g)* *h* *i*");

    expect(readAll()).toBe("*ab* **cd** *e\\![f](https://example.com/g)* *h* *i*");
  });

  it("writes a formula inside a paragraph on one line, without its comments", async () => {
    await showAsync("So $a\n+b%c\n\\%d$ is\nand $$e\nf$$ too");

    expect(readAll()).toBe("So $a +b\\%d$ is\nand $$e f$$ too");
  });

  it("reads math that isn't drawn as its text, and leaves the page and the range as they were", () => {
    showHtml("<p>So <span class=\"nol-markdown-math\">$a\n% b$</span></p><span class=\"nol-markdown-math nol-markdown-math-display\">$$c\n+ d$$</span>");
    const range = document.createRange();
    range.selectNodeContents(page);
    const before = page.innerHTML;

    expect([MarkdownSelection.textOf(range), page.innerHTML, range.startContainer, range.endContainer]).toEqual(["So $a % b$\n\n$$c\n+ d$$", before, page, page]);
  });

  it("reads a selection over the whole document, and one in an element outside it", () => {
    showHtml("<p>Words</p>");
    const whole = document.createRange();
    whole.selectNodeContents(document);
    const apart = document.createRange();
    const text = document.createTextNode("alone");
    apart.selectNodeContents(text);

    expect([MarkdownSelection.textOf(whole).includes("Words"), MarkdownSelection.textOf(apart)]).toEqual([true, ""]);
  });
});
