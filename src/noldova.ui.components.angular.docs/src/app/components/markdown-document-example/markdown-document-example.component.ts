/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type Signal, type WritableSignal, computed, signal } from "@angular/core";
import { MarkdownDocumentComponent, MarkdownDocumentView } from "@noldova/ui.components.angular/markdown";

@Component({
  selector: "nol-docs-markdown-document-example",
  imports: [MarkdownDocumentComponent],
  templateUrl: "./markdown-document-example.component.html",
  styleUrl: "./markdown-document-example.component.css"
})
export class MarkdownDocumentExampleComponent {
  protected readonly text: string = "Keep your notes in {notes folder}.\n\n- **Never** in the working folder.\n- Write there freely.";
  protected readonly variables: readonly string[] = ["notes folder"];
  protected readonly view: WritableSignal<MarkdownDocumentView> = signal(MarkdownDocumentView.Code);
  protected readonly shown: Signal<string> = computed(() => this.view() === MarkdownDocumentView.Code ? "the source" : "the preview");
}
