/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, ElementRef, type Signal, ViewEncapsulation, computed, input, model, output, signal, viewChild } from "@angular/core";

import "@noldova/context.core";

import { ButtonVariant } from "../../enums/button-variant.js";
import { MarkdownDocumentView } from "../../enums/markdown-document-view.js";
import type { IconName } from "../../models/icon-name.js";
import { MarkdownMarks } from "../../models/markdown-marks.js";
import type { TextSpan } from "../../models/text-span.js";
import { ButtonComponent } from "../button/button.component.js";
import { FieldMessageComponent } from "../field-message/field-message.component.js";
import { IconButtonComponent } from "../icon-button/icon-button.component.js";
import { MarkdownDocumentResources } from "../markdown-document/markdown-document.resources.js";
import { MarkdownViewComponent } from "../markdown-view/markdown-view.component.js";
import { ToolbarItemDirective } from "../toolbar/toolbar-item.directive.js";
import { ToolbarDirective } from "../toolbar/toolbar.directive.js";
import { TooltipDirective } from "../tooltip/tooltip.directive.js";
import { MarkdownEditorResources } from "./markdown-editor.resources.js";

@Component({
  selector: "nol-markdown-editor",
  imports: [ButtonComponent, FieldMessageComponent, IconButtonComponent, MarkdownViewComponent, ToolbarDirective, ToolbarItemDirective, TooltipDirective],
  templateUrl: "./markdown-editor.component.html",
  styleUrls: ["../code-block/code-block.component.css", "../markdown-document/markdown-document.component.css", "./markdown-editor.component.css"],
  encapsulation: ViewEncapsulation.None,
  host: {
    "class": "nol-markdown-editor",
    "(keydown)": "press($event)"
  }
})
export class MarkdownEditorComponent {
  private static count: number = 0;

  private readonly preview: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("preview");
  private readonly idPrefix: string = MarkdownEditorResources.formatEditorIdPrefix(MarkdownEditorComponent.count++);

  protected readonly partResources: typeof MarkdownEditorResources = MarkdownEditorResources;
  protected readonly documentResources: typeof MarkdownDocumentResources = MarkdownDocumentResources;
  protected readonly variants: typeof ButtonVariant = ButtonVariant;
  protected readonly messageId: string = `${this.idPrefix}${MarkdownEditorResources.messageIdSuffix}`;
  protected readonly isPreview: Signal<boolean> = computed(() => this.view() === MarkdownDocumentView.Preview);
  protected readonly viewGlyph: Signal<IconName> = computed(() =>
    this.view() === MarkdownDocumentView.Code ? MarkdownDocumentResources.markdownPreviewGlyph : MarkdownDocumentResources.markdownCodeGlyph);
  protected readonly viewLabel: Signal<string> = computed(() => MarkdownDocumentResources.viewLabels[this.view()]);
  protected readonly shownLabel: Signal<string> = computed(() => MarkdownDocumentResources.shownLabels[this.view()]);
  protected readonly fieldLabel: Signal<string> = computed(() => MarkdownEditorResources.formatFieldLabel(this.label()));
  protected readonly previewLabel: Signal<string> = computed(() =>
    MarkdownDocumentResources.formatPaneLabel(this.label(), MarkdownDocumentResources.shownLabels[MarkdownDocumentView.Preview]));
  protected readonly keysHint: Signal<string> = computed(() => MarkdownEditorResources.formatKeysHint(this.saveKeys()));
  protected readonly missing: Signal<readonly string[]> = computed(() => {
    const text = this.text();
    return this.required().filter(t => !text.includes(`${MarkdownEditorResources.variableOpen}${t}${MarkdownEditorResources.variableClose}`));
  });
  protected readonly message: Signal<string | null> = computed(() => {
    const missing = this.missing();
    return this.error() ?? (missing.length === 0 ? null : MarkdownEditorResources.formatMissing(missing));
  });
  protected readonly marks: MarkdownMarks;

  public readonly text = model.required<string>();
  public readonly label = input.required<string>();
  public readonly view = model<MarkdownDocumentView>(MarkdownDocumentView.Code);
  public readonly maxLines = input<number>(MarkdownDocumentResources.defaultMaxLines);
  public readonly variables = input<readonly string[]>([]);
  public readonly required = input<readonly string[]>([]);
  public readonly error = input<string | null>(null);
  public readonly saveKeys = input<string>(MarkdownEditorResources.defaultSaveKeys);
  public readonly save = output<string>();
  public readonly cancel = output<void>();
  public readonly linkActivate = output<string>();

  public constructor() {
    const unchanged: readonly TextSpan[] = [];
    this.marks = new MarkdownMarks({
      text: this.text,
      changes: signal(unchanged).asReadonly(),
      variables: this.variables,
      shown: computed(() => this.isPreview() ? this.preview().nativeElement : null),
      isSource: signal(false).asReadonly()
    });
  }

  protected toggle(): void {
    this.view.set(this.isPreview() ? MarkdownDocumentView.Code : MarkdownDocumentView.Preview);
  }

  protected edit(text: string): void {
    this.text.set(text);
  }

  protected requestSave(): void {
    if (this.missing().length === 0)
      this.save.emit(this.text());
  }

  // Ctrl or Cmd+Enter saves once however long it is held, and Escape cancels; neither acts while an input method composes text, which
  // takes those keys for itself, nor on a key press something inside the editor already handled.
  protected press(event: KeyboardEvent): void {
    if (event.isComposing || event.defaultPrevented)
      return;
    if (event.key === MarkdownEditorResources.saveKey && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      if (!event.repeat)
        this.requestSave();
    }
    else if (event.key === MarkdownEditorResources.cancelKey) {
      event.preventDefault();
      this.cancel.emit();
    }
  }
}
