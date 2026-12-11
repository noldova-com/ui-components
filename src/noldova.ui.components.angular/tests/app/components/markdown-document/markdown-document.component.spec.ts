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
import { MarkdownHighlightsFixture } from "../../../fixtures/markdown-highlights.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";

@Component({
  imports: [MarkdownDocumentComponent],
  template: `
    <div class="frame" style="width: 24rem">
      @if (isShown()) {
        <nol-markdown-document [text]="text()" label="Scratch folder" [(view)]="view" [maxHeight]="maxHeight()"
          [markFrom]="markFrom()" [variables]="variables()" />
      }
    </div>
  `
})
class MarkdownDocumentHostComponent {
  public readonly text: WritableSignal<string> = signal("Keep **short** notes in {scratch folder}.");
  public readonly view: WritableSignal<MarkdownDocumentView> = signal(MarkdownDocumentView.Code);
  public readonly maxHeight: WritableSignal<number> = signal(22.5);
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

  it("grows with its text up to its maximum height, then scrolls inside it, in either view", async () => {
    const long = Array.from({ length: 40 }, (_, index) => `- Line ${String(index + 1)}`).join("\n");
    await renderAsync(() => host().maxHeight.set(10));
    const short = shownBody().getBoundingClientRect().height;
    host().text.set(long);
    await fixture.whenStable();
    const capped = [shownBody().getBoundingClientRect().height, shownBody().scrollHeight > shownBody().clientHeight];
    await toggleAsync();

    expect(short).toBeLessThan(remToPixels(10));
    expect(capped).toEqual([remToPixels(10), true]);
    expect([shownBody().getBoundingClientRect().height, shownBody().scrollHeight > shownBody().clientHeight]).toEqual([remToPixels(10), true]);
  });

  it("marks the words that changed since its earlier text, in the code as written and in the preview by their words", async () => {
    await renderAsync(() => host().markFrom.set("Keep notes in {scratch folder}."));

    await marks.untilAsync(() => expect(marked(MarkdownMarkKind.Change)).toBe("**short** "));
    await toggleAsync();
    await marks.untilAsync(() => expect(marked(MarkdownMarkKind.Change)).toBe("short"));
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
});
