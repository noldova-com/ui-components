/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { MarkdownEditorComponent } from "../../../../src/app/components/markdown-editor/markdown-editor.component";
import { MarkdownDocumentView } from "../../../../src/app/enums/markdown-document-view";
import { MarkdownMarkKind } from "../../../../src/app/enums/markdown-mark-kind";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import type { ChangeSignalFixture } from "../../../fixtures/change-signal.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { MarkdownHighlightsFixture } from "../../../fixtures/markdown-highlights.fixture";

@Component({
  imports: [MarkdownEditorComponent],
  template: `
    <div class="frame" style="width: 24rem">
      <nol-markdown-editor [(text)]="text" label="Scratch folder" [(view)]="view" [variables]="variables()"
        [required]="required()" [error]="error()" [saveKeys]="saveKeys()"
        (save)="saved.push($event)" (cancel)="cancels = cancels + 1" />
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
  public readonly saved: string[] = [];
  public cancels: number = 0;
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

  afterEach(() => vi.restoreAllMocks());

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
