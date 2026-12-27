/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { MarkdownDocumentComponent } from "../../../../src/app/components/markdown-document/markdown-document.component";
import { MarkdownDocumentView } from "../../../../src/app/enums/markdown-document-view";
import { MarkdownMarkKind } from "../../../../src/app/enums/markdown-mark-kind";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import { CodeHighlighterTokens } from "../../../../src/app/models/code-highlighter-tokens";
import { ClipboardWriter } from "../../../../src/app/services/clipboard-writer";
import { provideCodeHighlighting } from "../../../../src/app/services/provide-code-highlighting";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { CodeHighlightingFixture } from "../../../../src/testing/models/code-highlighting-fixture";
import { ClipboardWriterFixture } from "../../../../src/testing/services/clipboard-writer-fixture";
import type { ChangeSignalFixture } from "../../../fixtures/change-signal.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { KeyScrollFixture } from "../../../fixtures/key-scroll.fixture";
import { MarkdownHighlightsFixture } from "../../../fixtures/markdown-highlights.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";

@Component({
  imports: [MarkdownDocumentComponent],
  template: `
    <div class="frame" style="width: 24rem" [style.--nol-text-code]="codeSize()">
      @if (isShown()) {
        <nol-markdown-document [text]="text()" label="Scratch folder" [(view)]="view" [maxLines]="maxLines()"
          [markFrom]="markFrom()" [variables]="variables()" (linkActivate)="links.push($event)" />
      }
    </div>
  `
})
class MarkdownDocumentHostComponent {
  public readonly text: WritableSignal<string> = signal("Keep **short** notes in {scratch folder}.");
  public readonly view: WritableSignal<MarkdownDocumentView> = signal(MarkdownDocumentView.Code);
  public readonly maxLines: WritableSignal<number> = signal(15);
  public readonly codeSize: WritableSignal<string> = signal("0.75rem");
  public readonly links: string[] = [];
  public readonly markFrom: WritableSignal<string | null> = signal(null);
  public readonly variables: WritableSignal<readonly string[]> = signal([]);
  public readonly isShown: WritableSignal<boolean> = signal(true);
}

describe("MarkdownDocumentComponent", () => {
  const clipboard = new ClipboardWriterFixture();
  let fixture: ComponentFixture<MarkdownDocumentHostComponent>;
  let marks: ChangeSignalFixture;

  const host = (): MarkdownDocumentHostComponent => fixture.componentInstance;
  const find = (selector: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), selector);
  const maybe = (selector: string): HTMLElement | null => DomFixture.maybe(DomFixture.host(fixture), selector);
  const document$ = (): HTMLElement => find(".nol-markdown-document");
  const viewButton = (): HTMLElement => find(".nol-markdown-document-view");
  const code = (): HTMLElement => find(".nol-code-block-body > code");
  const preview = (): HTMLElement => find(".nol-markdown-document-preview");
  const shownBody = (): HTMLElement => find(host().view() === MarkdownDocumentView.Code ? ".nol-code-block-body" : ".nol-markdown-document-preview");
  const remToPixels = (rem: number): number => rem * parseFloat(getComputedStyle(document.documentElement).fontSize);
  const marked = (kind: MarkdownMarkKind): string => MarkdownHighlightsFixture.marked(kind, shownBody()).join(String.empty);
  const linesOf = (count: number): string => Array.from({ length: count }, (_, index) => `- Line ${String(index + 1)}`).join("\n");
  const capOf = (codeRem: number, lines: number): number => remToPixels(codeRem * 1.5 * lines + 2 * 0.875);
  const scrolls = (element: HTMLElement): boolean => element.scrollHeight > element.clientHeight;
  const ruleOf = (rules: CSSRuleList, selector: string): CSSStyleRule | null => {
    for (const rule of rules) {
      if (rule instanceof CSSStyleRule && rule.selectorText.includes(selector))
        return rule;
      const inner = rule instanceof CSSGroupingRule ? ruleOf(rule.cssRules, selector) : null;
      if (!Object.isNull(inner))
        return inner;
    }
    return null;
  };
  const styleRuleOf = (selector: string): CSSStyleRule | null =>
    [...document.styleSheets].map(t => ruleOf(t.cssRules, selector)).find(t => !Object.isNull(t)) ?? null;

  const renderAsync = async (change: () => void = () => undefined): Promise<void> => {
    fixture = TestBed.createComponent(MarkdownDocumentHostComponent);
    change();
    await fixture.whenStable();
  };

  const toggleAsync = async (): Promise<void> => {
    viewButton().click();
    await fixture.whenStable();
  };

  beforeEach(() => {
    clipboard.texts.length = 0;
    TestBed.configureTestingModule({
      providers: [provideMarkdown(), provideCodeHighlighting(), { provide: CodeHighlighterTokens.tokenizeTimeLimit, useValue: 0 },
        CodeHighlightingFixture.sharedShiki,
        { provide: ClockTokens.timeSource, useValue: new TestTimeSource() }, { provide: ClipboardWriter, useValue: clipboard }]
    });
    marks = MarkdownHighlightsFixture.watch();
  });

  afterEach(() => vi.restoreAllMocks());

  it("shows its source as written, in code, by default, in a region named by its label, with Copy and Show preview in its toolbar", async () => {
    await renderAsync();
    const toolbar = find("[role=toolbar]");

    expect([document$().getAttribute("role"), document$().getAttribute("aria-label"), find(".nol-code-block-language").textContent,
      toolbar.getAttribute("aria-label")])
      .toEqual(["region", "Scratch folder", "Markdown", "Markdown actions"]);
    expect([...toolbar.querySelectorAll("button")].map(t => [t.getAttribute("aria-label"), t.querySelector(".nol-icon-button-glyph")?.textContent,
      t.getAttribute("aria-pressed")]))
      .toEqual([["Copy", "content_copy", null], ["Show preview", "visibility", null]]);
    expect([code().textContent, find(".nol-code-block-body").hidden, preview().hidden, maybe("nol-markdown-view")]).toEqual([host().text(), false, true, null]);
  });

  it("switches to its drawn text with Show preview and back with Show code, through its two-way view", async () => {
    await renderAsync();

    await toggleAsync();
    const shown = [host().view(), find(".nol-code-block-language").textContent, viewButton().getAttribute("aria-label"), viewButton().textContent?.trim(),
      find(".nol-code-block-body").hidden, preview().hidden, DomFixture.one(preview(), "strong").textContent];
    await toggleAsync();

    expect(shown).toEqual([MarkdownDocumentView.Preview, "Preview", "Show code", "code", true, false, "short"]);
    expect([host().view(), viewButton().getAttribute("aria-label"), find(".nol-code-block-body").hidden, maybe("nol-markdown-view")])
      .toEqual([MarkdownDocumentView.Code, "Show preview", false, null]);
  });

  it("opens in the view its owner binds", async () => {
    await renderAsync(() => host().view.set(MarkdownDocumentView.Preview));

    expect([find(".nol-code-block-language").textContent, preview().hidden, DomFixture.one(preview(), "p").textContent])
      .toEqual(["Preview", false, "Keep short notes in {scratch folder}."]);
  });

  it("copies its source as written in either view", async () => {
    await renderAsync();

    find(".nol-code-block-copy").click();
    await toggleAsync();
    find(".nol-code-block-copy").click();
    await fixture.whenStable();

    expect(clipboard.texts).toEqual([host().text(), host().text()]);
  });

  it.each([["0.75rem", 0.75], ["1rem", 1]])("shows 15 lines of code at a %s code size without scrolling, and scrolls a 16th, its cap following the code tokens",
    async (size, rem) => {
      await renderAsync(() => {
        host().codeSize.set(size);
        host().text.set(linesOf(15));
      });
      const fifteen = [scrolls(shownBody()), shownBody().getBoundingClientRect().height <= capOf(rem, 15)];
      host().text.set(linesOf(16));
      await fixture.whenStable();

      expect([fifteen, [scrolls(shownBody()), shownBody().getBoundingClientRect().height]]).toEqual([[false, true], [true, capOf(rem, 15)]]);
    });

  it("caps its view at the lines its owner gives, and its preview at the same height, each scrolling inside", async () => {
    await renderAsync(() => {
      host().maxLines.set(6);
      host().text.set(linesOf(40));
    });
    const code = [shownBody().getBoundingClientRect().height, scrolls(shownBody())];
    await toggleAsync();

    expect([code, [shownBody().getBoundingClientRect().height, scrolls(shownBody())]]).toEqual([[capOf(0.75, 6), true], [capOf(0.75, 6), true]]);
  });

  it("makes each view a tab stop named with its label and view, so a long text scrolls from the keyboard", async () => {
    await renderAsync(() => host().text.set(linesOf(40)));
    const body = find(".nol-code-block-body");
    const code = [body.tabIndex, body.getAttribute("role"), body.getAttribute("aria-label")];
    body.focus();
    const moved = await KeyScrollFixture.pressAsync(body, "{PageDown}") > 0;
    await toggleAsync();

    expect([code, moved]).toEqual([[0, "group", "Scratch folder, Markdown"], true]);
    expect([preview().tabIndex, preview().getAttribute("role"), preview().getAttribute("aria-label")]).toEqual([0, "group", "Scratch folder, Preview"]);
  });

  it("hands its owner the address of a link its preview's reader clicks or presses Enter on, and follows none", async () => {
    await renderAsync(() => {
      host().view.set(MarkdownDocumentView.Preview);
      host().text.set("See [the notes](https://example.com/notes).");
    });
    const link = DomFixture.one(preview(), "a");

    const prevented = [link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })),
      link.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter" }))];

    expect([prevented, host().links]).toEqual([[false, false], ["https://example.com/notes", "https://example.com/notes"]]);
  });

  it("marks the words that changed since its earlier text, in the code as written and in the preview by their words", async () => {
    await renderAsync(() => host().markFrom.set("Keep notes in {scratch folder}."));

    await marks.untilAsync(() => expect(marked(MarkdownMarkKind.Change)).toBe("**short** "));
    await toggleAsync();
    await marks.untilAsync(() => expect(marked(MarkdownMarkKind.Change)).toBe("short"));
  });

  it("marks the changed place of a word its text repeats, in the preview as in the code", async () => {
    await renderAsync(() => {
      host().text.set("Keep blue then blue.");
      host().markFrom.set("Keep blue then red.");
    });

    await marks.untilAsync(() => expect(MarkdownHighlightsFixture.marked(MarkdownMarkKind.Change, code())).toEqual(["blue"]));
    await toggleAsync();
    await marks.untilAsync(() => expect([...CSS.highlights.get("nol-markdown-change") ?? []].map(t => [t.startContainer.textContent, t.startOffset]))
      .toEqual([["Keep blue then blue.", 15]]));
  });

  it("fills its changed words without underlining them, and names the changed passages in its description in either view", async () => {
    await renderAsync(() => host().markFrom.set("Keep notes in {scratch folder}."));
    const describedBy = (): string | null => document$().getAttribute("aria-describedby");
    const description = (): string | null | undefined => document.getElementById(describedBy() ?? "")?.textContent;

    const code = description();
    await toggleAsync();

    expect([code, description(), styleRuleOf("::highlight(nol-markdown-change)")?.style.textDecorationLine, styleRuleOf("::highlight(nol-markdown-change)")?.style.backgroundColor])
      .toEqual(["Changed from the earlier text: “**short**”.", "Changed from the earlier text: “**short**”.", "", "var(--nol-added-background)"]);
    host().markFrom.set(null);
    await fixture.whenStable();
    expect(describedBy()).toBeNull();
  });

  it("names the first 20 changed passages and counts the rest", async () => {
    const words = Array.from({ length: 60 }, (_, index) => `word${String(index)}`);
    await renderAsync(() => {
      host().markFrom.set(words.join(" "));
      host().text.set(words.map((word, index) => index % 2 === 1 ? "x" : word).join(" "));
    });

    expect(document.getElementById(document$().getAttribute("aria-describedby") ?? "")?.textContent)
      .toBe(`Changed from the earlier text: ${Array.from({ length: 20 }, () => "“x”").join(", ")}, and 10 more.`);
  });

  it("marks again when its text changes, and marks nothing without an earlier text", async () => {
    await renderAsync(() => host().markFrom.set("Keep notes in {scratch folder}."));
    await marks.untilAsync(() => expect(marked(MarkdownMarkKind.Change)).toBe("**short** "));

    host().text.set("Keep notes in {scratch folder} always.");
    await fixture.whenStable();
    await marks.untilAsync(() => expect(marked(MarkdownMarkKind.Change)).toBe(" always"));
    host().markFrom.set(null);
    await fixture.whenStable();
    await marks.untilAsync(() => expect(marked(MarkdownMarkKind.Change)).toBe(""));
  });

  it("marks each of its variables in both views, and takes its marks back when it goes", async () => {
    await renderAsync(() => host().variables.set(["scratch folder", "teammate"]));

    await marks.untilAsync(() => expect(marked(MarkdownMarkKind.Variable)).toBe("{scratch folder}"));
    await toggleAsync();
    await marks.untilAsync(() => expect(marked(MarkdownMarkKind.Variable)).toBe("{scratch folder}"));
    host().isShown.set(false);
    await fixture.whenStable();

    expect([...CSS.highlights.get("nol-markdown-variable") ?? []]).toEqual([]);
  });

  it("draws a variable in a code color without a background in the source, and on the selected background in the preview", async () => {
    await renderAsync();
    const looks = [".nol-code-block-body", ".nol-markdown-document-preview"].map(t => styleRuleOf(`${t} ::highlight(nol-markdown-variable)`)?.style)
      .map(t => [t?.color, t?.backgroundColor]);

    expect(looks).toEqual([["var(--nol-code-variable)", ""], ["var(--nol-text-strong)", "var(--nol-selected)"]]);
  });
});
