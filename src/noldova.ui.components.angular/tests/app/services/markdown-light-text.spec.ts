/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type Signal, ViewEncapsulation, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { MarkdownViewComponent } from "../../../src/app/components/markdown-view/markdown-view.component";
import { MessageComponent } from "../../../src/app/components/message/message.component";
import { MessageSlotDirective } from "../../../src/app/components/message/message-slot.directive";
import { MessageAuthorKind } from "../../../src/app/enums/message-author-kind";
import { MessageLayout } from "../../../src/app/enums/message-layout";
import type { ILinkReferenceSource } from "../../../src/app/interfaces/i-link-reference-source";
import { LinkReference } from "../../../src/app/models/link-reference";
import { LinkReferenceImage } from "../../../src/app/models/link-reference-image";
import { MarkdownLightTextOptions } from "../../../src/app/models/markdown-light-text-options";
import { MarkdownLinkSchemes } from "../../../src/app/models/markdown-link-schemes";
import { MarkdownReaderResources } from "../../../src/app/models/markdown-reader.resources";
import { MentionCandidate } from "../../../src/app/models/mention-candidate";
import { MessageAuthor } from "../../../src/app/models/message-author";
import type { MessageBlock } from "../../../src/app/models/message-block";
import { MessageSlot } from "../../../src/app/models/message-slot";
import { MessageText } from "../../../src/app/models/message-text";
import { CodeAdvance } from "../../../src/app/services/code-advance";
import { MarkdownLightText } from "../../../src/app/services/markdown-light-text";
import { provideMarkdown } from "../../../src/app/services/provide-markdown";
import { Resources } from "../../../src/resources";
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
  new TextCase("a long run without a space", `${WORDS} ${"A".repeat(3000)} ${WORDS}\n\n- **${"AV".repeat(400)}** ${WORDS}`),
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

@Component({
  imports: [MessageComponent],
  template: `<div style="width: 40rem; margin-inline: 6rem"><nol-message [layout]="layout" [author]="author" [time]="time" [blocks]="blocks" labelId="label" /></div>`
})
class GutterMessageHostComponent {
  public readonly layout: MessageLayout = MessageLayout.Gutter;
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Agent);
  public readonly time: Date = new Date(2026, 9, 13, 10, 0, 0);
  public readonly blocks: readonly MessageBlock[] = [new MessageText(`${WORDS}\n\n${WORDS}`)];
}

// A bubble a reader sent while a reply was written, inside the reply, as an app shows it, and the same bubble alone.
@Component({
  imports: [MessageComponent, MessageSlotDirective],
  encapsulation: ViewEncapsulation.None,
  template: `<div class="app column">
      <nol-message [layout]="gutter" [author]="author" [time]="time" [blocks]="reply" labelId="reply">
        <ng-template nolMessageSlot="steer"><div class="steered"><nol-message [layout]="bubble" [author]="author" [time]="time" [blocks]="blocks" labelId="steer" /></div></ng-template>
      </nol-message>
    </div>
    <div class="alone"><nol-message [layout]="bubble" [author]="author" [time]="time" [blocks]="blocks" labelId="alone" /></div>`,
  styles: `.app.column .steered nol-message.nol-message-bubble .nol-message-run-content > nol-markdown-view .nol-markdown-blocks
    :is(.nol-markdown-paragraph, .nol-markdown-heading):not(:has(.picture)) { text-box: normal; }`
})
class SteeredBubbleHostComponent {
  public readonly gutter: MessageLayout = MessageLayout.Gutter;
  public readonly bubble: MessageLayout = MessageLayout.Bubble;
  public readonly author: MessageAuthor = new MessageAuthor("ada", "Ada", MessageAuthorKind.Person);
  public readonly time: Date = new Date(2026, 9, 13, 10, 0, 0);
  public readonly blocks: readonly MessageBlock[] = [new MessageText("Count the books too.")];
  public readonly reply: readonly MessageBlock[] = [new MessageText("One shelf is done."), new MessageSlot("steer")];
}

class KnownReference implements ILinkReferenceSource {
  public readonly known: WritableSignal<LinkReference | null> = signal(new LinkReference("example/app#42", "Issue", new LinkReferenceImage("")));

  public find(url: string): Signal<LinkReference | null> | null {
    return url.endsWith("/42") ? this.known : null;
  }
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

  it("marks the runs of blocks that end in text as the full view does", async () => {
    const fixture = await createAsync();
    const host = DomFixture.host(fixture);
    const runOf = (last: string): string => [...Array.from({ length: Resources.markdownRunLength - 1 }, (_, t) => `Text ${t}.`), last].join("\n\n");
    const text = [runOf("Last."), runOf("## Last"), runOf("> Last."), runOf("---"), "- last"].join("\n\n");
    fixture.componentInstance.text.set(text);
    await settleAsync(fixture, DomFixture.one(host, ".full"));
    DomFixture.one(host, ".light > .nol-markdown-view").replaceChildren(drawn(text));
    const marksIn = (name: string): readonly boolean[] => DomFixture.all(host, `.${name} .nol-markdown-block-run`).map(t => t.classList.contains("nol-markdown-ends-in-text"));

    expect([marksIn("full"), marksIn("light")]).toEqual([[true, false, true, false, true], [true, false, true, false, true]]);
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

  it("refuses a text whose code shows a run's output, also where its code can't be run, and draws one whose output is another block's", async () => {
    await createAsync();
    const text = "- item\n\n  ```ts\n  a\n  ```\n\n> ```sh\n> ls\n> ```";
    const withOutput = (index: number): MarkdownLightTextOptions => new MarkdownLightTextOptions([], true, MarkdownLinkSchemes.none, true, false, null, false, new Set([index]));

    expect([draw(text, withOutput(0)), draw(text, withOutput(1))]).toEqual([null, null]);
    expect(draw(text, withOutput(2))).not.toBeNull();
    expect(draw(SHELL, withOutput(0))).toBeNull();
  });

  it("keeps its places once the page's last full view is gone, also in a text with nothing copied from one", async () => {
    const fixture = await createAsync();
    const area = document.body.appendChild(document.createElement("div"));
    area.style.width = "420px";
    const view = area.appendChild(document.createElement("div"));
    view.className = "nol-markdown-view";
    try {
      view.append(drawn(`${WORDS}\n\n## Two\n\n- one\n- two\n\n> ${WORDS}\n\n| Run |\n| --- |\n| 1 |`));
      const before = placesIn(area);
      fixture.destroy();
      await RenderedFrameFixture.nextAsync();

      expect(placesIn(area)).toEqual(before);
    }
    finally {
      area.remove();
    }
  });

  it("takes the place of the full view in a message with a gutter, whose first and last lines are trimmed", async () => {
    await LoadedMarkdownParser.ofAsync();
    const fixture = TestBed.createComponent(GutterMessageHostComponent);
    await settleAsync(fixture, DomFixture.host(fixture));
    const content = DomFixture.one(DomFixture.host(fixture), ".nol-message-run-content");
    const full = placesIn(content);
    const light = document.createElement("div");
    light.className = "nol-markdown-view";
    light.append(drawn(`${WORDS}\n\n${WORDS}`));

    DomFixture.one(content, "nol-markdown-view").replaceWith(light);

    expect(placesIn(content)).toEqual(full);
  });

  it("leaves a bubble in a message with a gutter its own space where an app's rule of eight classes and two elements asks for it", async () => {
    await LoadedMarkdownParser.ofAsync();
    const fixture = TestBed.createComponent(SteeredBubbleHostComponent);
    const host = DomFixture.host(fixture);
    await settleAsync(fixture, host);
    const [steered, alone] = [".steered", ".alone"].map(t => DomFixture.one(host, `${t} .nol-message-run-content`));
    const trims = DomFixture.all(host, ".nol-markdown-paragraph").map(t => getComputedStyle(t).getPropertyValue("text-box-trim"));

    expect(trims).toEqual(["trim-both", "none", "none"]);
    expect(placesIn(DomFixture.present(steered))).toEqual(placesIn(DomFixture.present(alone)));
  });

  it("refuses a link that shows as a reference, and draws one the source doesn't know", async () => {
    await createAsync();
    const references = new KnownReference();
    const options = new MarkdownLightTextOptions([], true, MarkdownLinkSchemes.none, true, false, references);

    expect(draw("[a](https://example.com/42)", options)).toBeNull();
    expect(draw("[a](https://example.com/41)", options)).not.toBeNull();

    references.known.set(null);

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
    const before = "Before.";
    // The limit counts letters only, so spaces at the end of a line, which neither view draws, reach it without the time thousands of words take.
    const text = `${before}${" ".repeat(MarkdownReaderResources.markdownLengthLimit - before.length - 1)}\n${`**${WORDS}** `.repeat(3)}`;
    fixture.componentInstance.text.set(text);
    full.style.width = light.style.width = "800px";
    await settleAsync(fixture, full);

    DomFixture.one(light, ".nol-markdown-view").replaceChildren(drawn(text));

    expect(DomFixture.one(light, ".nol-markdown-plain").textContent).toContain(`**${WORDS}**`);
    expect(placesIn(light)).toEqual(placesIn(full));
  });

  it("draws a long run without a space without kerning in the same elements as the full view, also in a plain rest", async () => {
    const fixture = await createAsync();
    const host = DomFixture.host(fixture);
    const [full, light] = [DomFixture.one(host, ".full"), DomFixture.one(host, ".light")];
    const run = "A".repeat(600);
    const parts = Array.from({ length: 120 }, (_, t) => `word${t} **strong${t}**`).join(" ");
    const before = `Words.\n\n${run}\n\n- **${run}**\n- item\n\n${parts} ${run}`;
    const text = `${before}${" ".repeat(MarkdownReaderResources.markdownLengthLimit - before.length - 1)}\n${run}`;
    fixture.componentInstance.text.set(text);
    await settleAsync(fixture, full);
    const unkernedIn = (root: HTMLElement): readonly string[] => [...root.querySelectorAll(".nol-markdown-unbroken")].map(t => t.localName);

    DomFixture.one(light, ".nol-markdown-view").replaceChildren(drawn(text));

    // Of a paragraph with more than 100 parts, only the group of parts with the run.
    expect([unkernedIn(full), unkernedIn(light)]).toEqual([["p", "strong", "span", "p"], ["p", "strong", "span", "p"]]);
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
    const options = new MarkdownLightTextOptions([], true, MarkdownLinkSchemes.none, true, false, null, false, new Set(), 10);
    const text = drawn(`\`\`\`text\n${lines.join("\n")}\n\`\`\``, options);
    DomFixture.one(DomFixture.host(fixture), ".light .nol-markdown-view").append(text);
    const body = DomFixture.one(text, ".nol-code-block-body");

    expect(DomFixture.one(body, "code").textContent).toBe(lines.slice(0, 20).join("\n"));
    expect(body.getBoundingClientRect().height).toBe(10 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize));
    expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
  });
});
