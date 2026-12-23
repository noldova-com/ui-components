/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { MarkdownViewComponent } from "../../../src/app/components/markdown-view/markdown-view.component";
import { LinkReference } from "../../../src/app/models/link-reference";
import { LinkReferenceImage } from "../../../src/app/models/link-reference-image";
import { MarkdownLightTextOptions } from "../../../src/app/models/markdown-light-text-options";
import { MarkdownLinkSchemes } from "../../../src/app/models/markdown-link-schemes";
import { MentionCandidate } from "../../../src/app/models/mention-candidate";
import { CodeAdvance } from "../../../src/app/services/code-advance";
import { MarkdownLightText } from "../../../src/app/services/markdown-light-text";
import { provideMarkdown } from "../../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../fixtures/dom.fixture";
import { LayoutSettleFixture } from "../../fixtures/layout-settle.fixture";
import { LoadedMarkdownParser } from "../../fixtures/loaded-markdown-parser.fixture";
import { RenderedFrameFixture } from "../../fixtures/rendered-frame.fixture";

const WORDS = "The shelf keeps each book once and answers a search from memory, so a second look costs nothing.";

class TextCase {
  public readonly name: string;
  public readonly text: string;

  public constructor(name: string, text: string) {
    this.name = name;
    this.text = text;
  }
}

const TEXTS: readonly TextCase[] = [
  new TextCase("paragraphs with marks and breaks",
    `${WORDS}\n\nSome *soft*, **strong**, ~~gone~~, \`inline\` words.\nA soft break, a hard one\\\nand [a link](https://example.com/), [a path](notes/a.md).`),
  new TextCase("mentions", `@Mona Lisa asks @Octo Cat, [Mona](mention:one) and [nobody](mention:three). ${WORDS}`),
  new TextCase("headings", `# One\n\n${WORDS}\n\n## Two\n\n${WORDS}\n\n### Three`),
  new TextCase("lists in lists", `- one\n- two ${WORDS}\n\n  A second paragraph.\n\n  1. first\n  2. second\n\n7. seven\n8. eight`),
  new TextCase("task lists", `- [ ] open ${WORDS}\n- [x] done\n- [x] done too`),
  new TextCase("quotes and rules", `> ${WORDS}\n>\n> - in a quote\n\n---\n\n${WORDS}`),
  new TextCase("tables", "| Run | Books | Time |\n| --- | :-: | --: |\n| 1 | 1000 | 12 ms |\n| **2** | `2000` | [19 ms](https://example.com/) |"),
  new TextCase("code", "```ts\nexport class Shelf {\n\n  private readonly books = new Map();\n}\n```\n\nBetween.\n\n```\nplain\n```\n\n    indented"),
  new TextCase("code with a line that scrolls", `\`\`\`text\n${WORDS.repeat(3)}\nshort\n\`\`\``),
  new TextCase("empty code", "Before.\n\n```ts\n```\n\nAfter."),
  new TextCase("code past its height", `\`\`\`text\n${Array.from({ length: 200 }, (_, t) => `line ${t}`).join("\n")}\n\`\`\``),
  new TextCase("a paragraph of more than 100 parts", Array.from({ length: 120 }, (_, t) => `word${t} **strong${t}**`).join(" "))
];

const MENTIONS: readonly MentionCandidate[] = [new MentionCandidate("one", "Mona Lisa"), new MentionCandidate("two", "Octo Cat", { unavailable: true })];
const SHELL = "```sh\nls\n```";

@Component({
  imports: [MarkdownViewComponent],
  template: `<div class="full"><nol-markdown-view [text]="text()" [mentions]="mentions" /></div>
    <div class="light"><div class="nol-markdown-view"></div></div>`
})
class LightTextHostComponent {
  public readonly text: WritableSignal<string> = signal("```ts\nfirst\n```");
  public readonly mentions: readonly MentionCandidate[] = MENTIONS;
}

describe("MarkdownLightText", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideMarkdown()] });
    AppearanceFixture.apply();
  });

  afterEach(() => AppearanceFixture.reset());

  async function settleAsync(fixture: ComponentFixture<unknown>, root: HTMLElement): Promise<void> {
    await LayoutSettleFixture.settledAsync("the full view", () => `${String(root.getBoundingClientRect().height)} ${root.innerHTML.length}`, async () => {
      await RenderedFrameFixture.nextAsync();
      await fixture.whenStable();
    });
  }

  async function createAsync(): Promise<ComponentFixture<LightTextHostComponent>> {
    await LoadedMarkdownParser.ofAsync();
    const fixture = TestBed.createComponent(LightTextHostComponent);
    await settleAsync(fixture, DomFixture.one(DomFixture.host(fixture), ".full"));
    return fixture;
  }

  function draw(text: string, options: MarkdownLightTextOptions = new MarkdownLightTextOptions(MENTIONS)): HTMLElement | null {
    return TestBed.inject(MarkdownLightText).draw(text, options);
  }

  function drawn(text: string, options?: MarkdownLightTextOptions): HTMLElement {
    return DomFixture.present(draw(text, options));
  }

  function boxesOf(name: string, boxes: Iterable<DOMRect>, start: DOMRect): readonly string[] {
    return [...boxes].map(t => `${name} ${[t.left - start.left, t.top - start.top, t.width, t.height].map(u => u.toFixed(2)).join(" ")}`);
  }

  // The boxes of each element and each line of text, but for what a code block's body holds, where only the code's first line is compared, since the
  // full view draws a line for each line and the light text one text.
  function placesIn(root: HTMLElement): readonly string[] {
    const start = root.getBoundingClientRect();
    const range = document.createRange();
    const places = [`height ${start.height.toFixed(2)}`];
    const walker = document.createTreeWalker(DomFixture.one(root, ".nol-markdown-blocks"), NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); !Object.isNull(node); node = walker.nextNode()) {
      const parent = DomFixture.present(node.parentElement);
      if (!Object.isNull(parent.closest(".nol-code-block-body, .nol-code-block-advance")))
        continue;
      if (node instanceof Element)
        places.push(...boxesOf(node.tagName.toLowerCase(), node.getClientRects(), start));
      else {
        range.selectNodeContents(node);
        places.push(...boxesOf(node.textContent ?? String.empty, range.getClientRects(), start));
      }
    }
    for (const code of DomFixture.all(root, ".nol-code-block-body code").filter(t => t.textContent.length > 0)) {
      const first = DomFixture.firstTextOf(code);
      range.setStart(first, 0);
      range.setEnd(first, 1);
      places.push(...boxesOf("letter", range.getClientRects(), start));
    }
    return places;
  }

  for (const { name, text } of TEXTS)
    it(`draws ${name} where the full view does, at each width and text size`, async () => {
      const fixture = await createAsync();
      const host = DomFixture.host(fixture);
      const [full, light] = [DomFixture.one(host, ".full"), DomFixture.one(host, ".light")];
      fixture.componentInstance.text.set(text);
      for (const size of [12, 14, 18])
        for (const width of [260, 420, 800]) {
          AppearanceFixture.apply(undefined, undefined, size);
          full.style.width = light.style.width = `${width}px`;
          await settleAsync(fixture, full);

          DomFixture.one(light, ".nol-markdown-view").replaceChildren(drawn(text));

          expect(placesIn(light), `${size} px of text in ${width} px`).toEqual(placesIn(full));
        }
    });

  it("draws nothing before the parser has loaded", () => {
    expect(draw("a")).toBeNull();
  });

  it("draws nothing without a parser", () => {
    TestBed.resetTestingModule();

    expect(draw("a")).toBeNull();
  });

  it("draws code only once a code block has measured its letters", async () => {
    await LoadedMarkdownParser.ofAsync();
    expect(draw(SHELL)).toBeNull();
    expect(draw("a")).not.toBeNull();

    await createAsync();

    expect(draw(SHELL)).not.toBeNull();
  });

  it("refuses what needs the full view, at any depth, and draws it where the view shows it plain", async () => {
    await createAsync();
    const files = new MarkdownLightTextOptions([], true, MarkdownLinkSchemes.none, true, true);
    const noMath = new MarkdownLightTextOptions([], true, MarkdownLinkSchemes.none, false);
    const shell = new MarkdownLightTextOptions([], true, MarkdownLinkSchemes.none, true, false, null, true);

    const refused = [draw("![shelf](https://example.com/a.png)"), draw("> - ![shelf](https://example.com/a.png)"), draw("$a^2$"),
      draw("[a](notes/a.md)", files), draw(SHELL, shell), draw("``` BASH \nls\n```", shell)];
    const shown = [drawn("$a^2$", noMath), drawn("[a](https://example.com/)", files), drawn("```ts\na\n```", shell), drawn("```\na\n```", shell)];

    expect(refused).toEqual([null, null, null, null, null, null]);
    expect(shown.map(t => t.childElementCount)).toEqual([1, 1, 1, 1]);
  });

  it("refuses a link that shows as a reference, and draws one the source doesn't know", async () => {
    await createAsync();
    const reference = new LinkReference("example/app#42", "Issue", new LinkReferenceImage(""));
    const known: WritableSignal<LinkReference | null> = signal(reference);
    const options = new MarkdownLightTextOptions([], true, MarkdownLinkSchemes.none, true, false, { find: t => t.endsWith("/42") ? known : null });

    expect(draw("[a](https://example.com/42)", options)).toBeNull();
    expect(draw("[a](https://example.com/41)", options)).not.toBeNull();

    known.set(null);

    expect(draw("[a](https://example.com/42)", options)).not.toBeNull();
  });

  it("marks mentions as the full view does", async () => {
    await createAsync();
    const text = "@Mona Lisa, @Octo Cat, [Mona](mention:one), [**Octo**](mention:two) and [nobody](mention:three)";
    const marks = (options: MarkdownLightTextOptions): readonly string[] => DomFixture.all(drawn(text, options), ".nol-markdown-mention")
      .map(t => t.classList.contains("nol-markdown-mention-unavailable") ? `${t.textContent} unavailable` : t.textContent);

    expect(marks(new MarkdownLightTextOptions(MENTIONS))).toEqual(["@Mona Lisa", "@Octo Cat unavailable", "Mona", "Octo unavailable"]);
    expect(marks(new MarkdownLightTextOptions(MENTIONS, false))).toEqual(["Mona", "Octo unavailable"]);
    expect(marks(new MarkdownLightTextOptions())).toEqual([]);
    expect(drawn(text).textContent).toBe("@Mona Lisa, @Octo Cat, Mona, Octo and nobody");
  });

  it("follows no link", async () => {
    const fixture = await createAsync();
    const text = drawn("[a](https://example.com/)");
    DomFixture.one(DomFixture.host(fixture), ".light").append(text);
    const link = DomFixture.one(text, "a");

    expect(["click", "auxclick"].map(t => link.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true })))).toEqual([false, false]);
    expect([link.getAttribute("href"), link.draggable]).toEqual(["https://example.com/", false]);
  });

  it("gives its code the letter spacing the last code block measured", async () => {
    await createAsync();
    TestBed.inject(CodeAdvance).ratio = "0.75";

    expect(DomFixture.one(drawn("```ts\na\n```"), "nol-code-block").style.getPropertyValue("--nol-code-advance-ratio")).toBe("0.75");
  });

  it("draws a text past the longest one it reads plain, where the full view does", async () => {
    const fixture = await createAsync();
    const host = DomFixture.host(fixture);
    const [full, light] = [DomFixture.one(host, ".full"), DomFixture.one(host, ".light")];
    const rest = `**${WORDS}** `.repeat(2_100);
    const text = `Before.\n${rest}`;
    fixture.componentInstance.text.set(text);
    full.style.width = light.style.width = "800px";
    await settleAsync(fixture, full);

    DomFixture.one(light, ".nol-markdown-view").replaceChildren(drawn(text));

    expect(DomFixture.one(light, ".nol-markdown-plain").textContent).toContain(`**${WORDS}**`);
    expect(placesIn(light)).toEqual(placesIn(full));
  });

  it("numbers a list from the number it starts with", async () => {
    await LoadedMarkdownParser.ofAsync();

    expect(DomFixture.one(drawn("7. seven\n8. eight"), "ol").getAttribute("start")).toBe("7");
  });

  it("names headings and task marks as the full view does, each done mark with a mask of its own", async () => {
    await createAsync();
    const text = drawn("### Three\n\n- [ ] open\n- [x] done\n- [x] done too");
    const heading = DomFixture.one(text, ".nol-markdown-heading");

    expect([heading.role, heading.ariaLevel, heading.dataset["level"]]).toEqual(["heading", "3", "3"]);
    expect(DomFixture.all(text, ".nol-markdown-task-mark").map(t => [t.role, t.ariaLabel])).toEqual([["img", "Not done"], ["img", "Done"], ["img", "Done"]]);
    const masks = DomFixture.allOf(text, "mask", SVGMaskElement).map(t => `url(#${t.id})`);
    expect(new Set(masks).size).toBe(2);
    expect(DomFixture.allOf(text, "[mask]", SVGCircleElement).map(t => t.getAttribute("mask"))).toEqual(masks);
  });

  it("holds only the code its greatest height can show, at that height", async () => {
    const fixture = await createAsync();
    const lines = Array.from({ length: 200 }, (_, t) => `line ${t}`);
    const options = new MarkdownLightTextOptions([], true, MarkdownLinkSchemes.none, true, false, null, false, 10);
    const text = drawn(`\`\`\`text\n${lines.join("\n")}\n\`\`\``, options);
    DomFixture.one(DomFixture.host(fixture), ".light .nol-markdown-view").append(text);
    const body = DomFixture.one(text, ".nol-code-block-body");

    expect(DomFixture.one(body, "code").textContent).toBe(lines.slice(0, 20).join("\n"));
    expect(body.getBoundingClientRect().height).toBe(10 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize));
    expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
  });
});
