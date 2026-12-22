/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, ElementRef, type Signal, ViewEncapsulation, computed, input, model, output, viewChild } from "@angular/core";

import "@noldova/context.core";

import { MarkdownDocumentView } from "../../enums/markdown-document-view.js";
import { CodeBlockElements } from "../../models/code-block-elements.js";
import { DiffWordChanges } from "../../models/diff-word-changes.js";
import type { IconName } from "../../models/icon-name.js";
import { MarkdownCodeSource } from "../../models/markdown-code-source.js";
import { MarkdownMarks } from "../../models/markdown-marks.js";
import { TextSpan } from "../../models/text-span.js";
import { CodeBlockBehavior } from "../code-block/code-block-behavior.js";
import { IconButtonComponent } from "../icon-button/icon-button.component.js";
import { MarkdownViewComponent } from "../markdown-view/markdown-view.component.js";
import { ToolbarItemDirective } from "../toolbar/toolbar-item.directive.js";
import { ToolbarDirective } from "../toolbar/toolbar.directive.js";
import { TooltipDirective } from "../tooltip/tooltip.directive.js";
import { MarkdownDocumentResources } from "./markdown-document.resources.js";

@Component({
  selector: "nol-markdown-document",
  imports: [IconButtonComponent, MarkdownViewComponent, ToolbarDirective, ToolbarItemDirective, TooltipDirective],
  templateUrl: "./markdown-document.component.html",
  styleUrls: ["../code-block/code-block.component.css", "./markdown-document.component.css"],
  encapsulation: ViewEncapsulation.None,
  host: {
    "class": "nol-code-block nol-code-block-wrapped nol-markdown-document",
    "role": "region",
    "ngSkipHydration": "true",
    "[attr.aria-label]": "label()",
    "[attr.aria-describedby]": "changesSummary() === null ? null : changesId",
    "[class.nol-markdown-document-previewed]": "isPreview()",
    "[style.--nol-markdown-document-max-lines]": "maxLines()",
    "[style.--nol-code-advance-ratio]": "code.advanceRatio()",
    "[style.--nol-code-scrollbar-height]": "code.scrollbarHeight()"
  }
})
export class MarkdownDocumentComponent {
  private static count: number = 0;

  private readonly codeText: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("text");
  private readonly body: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("body");
  private readonly advanceOne: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("advanceOne");
  private readonly advanceRun: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("advanceRun");
  private readonly preview: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("preview");

  protected readonly partResources: typeof MarkdownDocumentResources = MarkdownDocumentResources;
  protected readonly changesId: string =
    `${MarkdownDocumentResources.formatDocumentIdPrefix(MarkdownDocumentComponent.count++)}${MarkdownDocumentResources.changesIdSuffix}`;
  protected readonly code: CodeBlockBehavior;
  protected readonly marks: MarkdownMarks;
  protected readonly isPreview: Signal<boolean> = computed(() => this.view() === MarkdownDocumentView.Preview);
  protected readonly viewGlyph: Signal<IconName> = computed(() =>
    this.view() === MarkdownDocumentView.Code ? MarkdownDocumentResources.markdownPreviewGlyph : MarkdownDocumentResources.markdownCodeGlyph);
  protected readonly viewLabel: Signal<string> = computed(() => MarkdownDocumentResources.viewLabels[this.view()]);
  protected readonly shownLabel: Signal<string> = computed(() => MarkdownDocumentResources.shownLabels[this.view()]);
  protected readonly codeLabel: Signal<string> = computed(() =>
    MarkdownDocumentResources.formatPaneLabel(this.label(), MarkdownDocumentResources.shownLabels[MarkdownDocumentView.Code]));
  protected readonly previewLabel: Signal<string> = computed(() =>
    MarkdownDocumentResources.formatPaneLabel(this.label(), MarkdownDocumentResources.shownLabels[MarkdownDocumentView.Preview]));
  protected readonly changes: Signal<readonly TextSpan[]> = computed(() => {
    const from = this.markFrom();
    return Object.isNull(from) ? [] : DiffWordChanges.of(from, this.text(), MarkdownDocumentResources.markLengthLimit).newChanges
      .map(t => new TextSpan(t.start, t.end));
  });
  protected readonly changesSummary: Signal<string | null> = computed(() => {
    const text = this.text();
    const passages = this.changes().map(t => text.slice(t.start, t.end).trim()).filter(t => t.length > 0);
    return passages.length === 0 ? null : MarkdownDocumentResources.formatChanges(passages);
  });

  public readonly text = input.required<string>();
  public readonly label = input.required<string>();
  public readonly view = model<MarkdownDocumentView>(MarkdownDocumentView.Code);
  public readonly maxLines = input<number>(MarkdownDocumentResources.defaultMaxLines);
  public readonly markFrom = input<string | null>(null);
  public readonly variables = input<readonly string[]>([]);
  public readonly linkActivate = output<string>();

  public constructor() {
    this.code = new CodeBlockBehavior(new MarkdownCodeSource(this.text), new CodeBlockElements(this.codeText, this.body, this.advanceOne, this.advanceRun));
    this.marks = new MarkdownMarks({
      text: this.text,
      changes: this.changes,
      variables: this.variables,
      shown: computed(() => (this.isPreview() ? this.preview() : this.codeText()).nativeElement),
      isSource: computed(() => !this.isPreview())
    });
  }

  protected ngAfterViewInit(): void {
    this.code.draw();
  }

  protected toggle(): void {
    this.view.set(this.isPreview() ? MarkdownDocumentView.Code : MarkdownDocumentView.Preview);
  }
}
