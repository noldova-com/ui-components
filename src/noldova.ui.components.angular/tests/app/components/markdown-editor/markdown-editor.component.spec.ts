/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { MarkdownEditorComponent } from "../../../../src/app/components/markdown-editor/markdown-editor.component";
import { MarkdownDocumentView } from "../../../../src/app/enums/markdown-document-view";
import { MarkdownMarkKind } from "../../../../src/app/enums/markdown-mark-kind";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import type { ChangeSignalFixture } from "../../../fixtures/change-signal.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { MarkdownHighlightsFixture } from "../../../fixtures/markdown-highlights.fixture";

@Component({
  imports: [MarkdownEditorComponent],
  template: `
    <div class="frame" style="width: 24rem">
      <nol-markdown-editor [(text)]="text" label="Scratch folder" [(view)]="view" [variables]="variables()"
        [required]="required()" [error]="error()" [saveKeys]="saveKeys()" [maxLines]="maxLines()"
        (save)="saved.push($event)" (cancel)="cancels = cancels + 1" (linkActivate)="links.push($event)" />
    </div>
  `
})
class MarkdownEditorHostComponent {
  public readonly text: WritableSignal<string> = signal("Keep notes in {scratch folder}.");
  public readonly view: WritableSignal<MarkdownDocumentView> = signal(MarkdownDocumentView.Code);
  public readonly variables: WritableSignal<readonly string[]> = signal(["scratch folder"]);
  public readonly required: WritableSignal<readonly string[]> = signal(["scratch folder"]);
  public readonly error: WritableSignal<string | null> = signal(null);
  public readonly saveKeys: WritableSignal<string> = signal("Ctrl+Enter");
  public readonly maxLines: WritableSignal<number> = signal(15);
  public readonly saved: string[] = [];
  public cancels: number = 0;
  public readonly links: string[] = [];
}

describe("MarkdownEditorComponent", () => {
  let fixture: ComponentFixture<MarkdownEditorHostComponent>;
  let marks: ChangeSignalFixture;

  const host = (): MarkdownEditorHostComponent => fixture.componentInstance;
  const find = (selector: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), selector);
  const maybe = (selector: string): HTMLElement | null => DomFixture.maybe(DomFixture.host(fixture), selector);
  const field = (): HTMLTextAreaElement => DomFixture.oneOf(DomFixture.host(fixture), ".nol-markdown-editor-field", HTMLTextAreaElement);
  const save = (): HTMLButtonElement => DomFixture.oneOf(DomFixture.host(fixture), ".nol-markdown-editor-save", HTMLButtonElement);

  const renderAsync = async (): Promise<void> => {
    fixture = TestBed.createComponent(MarkdownEditorHostComponent);
    await fixture.whenStable();
  };

  const color = (token: string): string => {
    const probe = document.body.appendChild(document.createElement("div"));
    probe.style.borderTopColor = `var(${token})`;
    const value = getComputedStyle(probe).borderTopColor;
    probe.remove();
    return value;
  };

  const typeAsync = async (text: string): Promise<void> => {
    field().value = text;
    field().dispatchEvent(new Event("input"));
    await fixture.whenStable();
  };

  const pressAsync = async (init: KeyboardEventInit): Promise<boolean> => {
    const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
    field().dispatchEvent(event);
    await fixture.whenStable();
    return event.defaultPrevented;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideMarkdown()] });
    marks = MarkdownHighlightsFixture.watch();
  });

  afterEach(() => {
    AppearanceFixture.reset();
    vi.restoreAllMocks();
  });

  it("edits its source in a field named with its label and Markdown, in a group named by its label, with Save, Cancel and their keys", async () => {
    await renderAsync();

    const box = find(".nol-markdown-editor-box");
    expect([box.getAttribute("role"), box.getAttribute("aria-label"), field().getAttribute("aria-label"), field().value, field().spellcheck,
      find(".nol-code-block-language").textContent, find(".nol-markdown-document-view").getAttribute("aria-label")])
      .toEqual(["group", "Scratch folder", "Scratch folder, Markdown", host().text(), false, "Markdown", "Show preview"]);
    expect([save().textContent?.trim(), save().disabled, find(".nol-markdown-editor-cancel").textContent?.trim(),
      find(".nol-markdown-editor-keys").textContent, maybe("nol-field-message")])
      .toEqual(["Save", false, "Cancel", "Ctrl+Enter saves · Escape cancels", null]);
  });

  it("changes its two-way text as it is typed in, and saves it with Save", async () => {
    await renderAsync();

    await typeAsync("Keep probes in {scratch folder}.");
    save().click();

    expect([host().text(), host().saved]).toEqual(["Keep probes in {scratch folder}.", ["Keep probes in {scratch folder}."]]);
  });

  it("disables Save and says which required variables a text lacks, and saves nothing with the save keys then", async () => {
    await renderAsync();
    host().required.set(["scratch folder", "teammate", "chat"]);
    await fixture.whenStable();

    await typeAsync("Keep notes {chat}.");
    const message = find("nol-field-message");
    const pressed = await pressAsync({ key: "Enter", ctrlKey: true });

    expect([save().disabled, message.textContent?.trim(), message.id, field().getAttribute("aria-describedby"),
      field().getAttribute("aria-invalid"), pressed, host().saved])
      .toEqual([true, "This text needs {scratch folder} and {teammate}.", field().getAttribute("aria-describedby"), message.id, "true", true, []]);
    host().required.set(["scratch folder"]);
    await fixture.whenStable();
    expect(find("nol-field-message").textContent?.trim()).toBe("This text needs {scratch folder}.");
  });

  it("takes the error border while invalid and keeps it, with a ring of its color, while it holds the focus", async () => {
    AppearanceFixture.apply();
    await renderAsync();
    const box = find(".nol-markdown-editor-box");
    const look = (): readonly unknown[] => [box.matches(":focus-within"), getComputedStyle(box).borderTopColor, getComputedStyle(box).boxShadow];
    await userEvent.click(field());
    const validFocused = look();
    await userEvent.click(document.body);

    host().error.set("Example keeps this text.");
    await fixture.whenStable();
    const invalid = [box.classList.contains("nol-markdown-editor-invalid"), ...look()];
    await userEvent.click(field());
    const invalidFocused = look();

    expect([validFocused, invalid, invalidFocused]).toEqual([[true, color("--nol-accent"), "none"], [true, false, color("--nol-error"), "none"],
      [true, color("--nol-error"), `${color("--nol-error")} 0px 0px 0px ${getComputedStyle(box).borderTopWidth}`]]);
  });

  it("keeps its field and its preview within a small line cap, the field's own least height giving way to it", async () => {
    AppearanceFixture.apply();
    await renderAsync();
    host().maxLines.set(3);
    await fixture.whenStable();
    const empty = field().getBoundingClientRect().height;
    host().text.set(Array.from({ length: 40 }, (_, i) => `Line ${i + 1}`).join("\n\n"));
    await fixture.whenStable();
    find(".nol-markdown-document-view").click();
    await fixture.whenStable();
    const pane = find(".nol-markdown-document-preview");
    const style = getComputedStyle(field());
    const cap = parseFloat(style.lineHeight) * 3 + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);

    expect([Math.abs(empty - cap) < 1, Math.abs(pane.getBoundingClientRect().height - cap) < 1, pane.scrollHeight > pane.clientHeight])
      .toEqual([true, true, true]);
  });

  it("makes its preview a tab stop named with its label, and hands its owner the address of a link the preview activates", async () => {
    await renderAsync();
    await typeAsync("See [the notes](https://example.com/notes).");
    find(".nol-markdown-document-view").click();
    await fixture.whenStable();
    const pane = find(".nol-markdown-document-preview");

    DomFixture.one(pane, "a").click();

    expect([pane.tabIndex, pane.getAttribute("role"), pane.getAttribute("aria-label"), host().links])
      .toEqual([0, "group", "Scratch folder, Preview", ["https://example.com/notes"]]);
  });

  it("shows its owner's error in place of the missing variables, and drops it when cleared", async () => {
    await renderAsync();

    host().error.set("Example keeps this text.");
    await fixture.whenStable();
    const shown = [find("nol-field-message").textContent?.trim(), field().getAttribute("aria-invalid"), save().disabled];
    host().error.set(null);
    await fixture.whenStable();

    expect(shown).toEqual(["Example keeps this text.", "true", false]);
    expect([maybe("nol-field-message"), field().getAttribute("aria-invalid"), field().getAttribute("aria-describedby")]).toEqual([null, null, null]);
  });

  it("saves with Ctrl+Enter or Cmd+Enter in either view, cancels with Cancel or Escape, and lets other keys type", async () => {
    await renderAsync();

    const control = await pressAsync({ key: "Enter", ctrlKey: true });
    const command = await pressAsync({ key: "Enter", metaKey: true });
    const plain = await pressAsync({ key: "Enter" });
    find(".nol-markdown-document-view").click();
    await fixture.whenStable();
    find(".nol-markdown-document-view").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true, bubbles: true }));
    const escape = await pressAsync({ key: "Escape" });
    find(".nol-markdown-editor-cancel").click();

    expect([control, command, plain, escape, host().saved.length, host().cancels]).toEqual([true, true, false, true, 3, 2]);
  });

  it("leaves Escape and Ctrl+Enter to an input method while it composes, and to a part inside that already handled them", async () => {
    await renderAsync();

    const composing = [await pressAsync({ key: "Escape", isComposing: true }), await pressAsync({ key: "Enter", ctrlKey: true, isComposing: true })];
    const handled = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    handled.preventDefault();
    field().dispatchEvent(handled);
    await fixture.whenStable();

    expect([composing, host().saved.length, host().cancels]).toEqual([[false, false], 0, 0]);
  });

  it("saves once for a held Ctrl+Enter, still keeping its repeats from typing new lines", async () => {
    await renderAsync();

    const pressed = [await pressAsync({ key: "Enter", ctrlKey: true }), await pressAsync({ key: "Enter", ctrlKey: true, repeat: true }),
      await pressAsync({ key: "Enter", ctrlKey: true, repeat: true })];

    expect([pressed, host().saved.length]).toEqual([[true, true, true], 1]);
  });

  it("names its save keys as its owner binds them", async () => {
    await renderAsync();

    host().saveKeys.set("⌘Return");
    await fixture.whenStable();

    expect(find(".nol-markdown-editor-keys").textContent).toBe("⌘Return saves · Escape cancels");
  });

  it("shows its draft drawn with Show preview, marking its variables, and keeps the field's text and selection for Show code", async () => {
    await renderAsync();
    await typeAsync("Keep **notes** in {scratch folder}.");
    field().setSelectionRange(5, 13);

    find(".nol-markdown-document-view").click();
    await fixture.whenStable();
    const preview = find(".nol-markdown-document-preview");
    await marks.untilAsync(() => expect(MarkdownHighlightsFixture.marked(MarkdownMarkKind.Variable, preview)).toEqual(["{scratch folder}"]));
    const shown = [host().view(), field().hidden, preview.hidden, DomFixture.one(preview, "strong").textContent, find(".nol-code-block-language").textContent];
    find(".nol-markdown-document-view").click();
    await fixture.whenStable();

    expect(shown).toEqual([MarkdownDocumentView.Preview, true, false, "notes", "Preview"]);
    expect([host().view(), field().hidden, field().value, field().selectionStart, field().selectionEnd, maybe("nol-markdown-view")])
      .toEqual([MarkdownDocumentView.Code, false, "Keep **notes** in {scratch folder}.", 5, 13, null]);
  });
});
