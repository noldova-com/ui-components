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
  protected readonly text: string = "Keep your notes in {notes folder}.\n\n- **Never** in the working folder."
    + "\n- Read [the guide](https://example.org/guide(v2)) first.\n- Keep the **blue**berry label.";
  protected readonly earlier: string = "Keep your notes in {notes folder}.\n\n- **Never** in the working folder."
    + "\n- Read [the guide](https://example.org/guide(v1)) first.\n- Keep the **red**berry label.";
  protected readonly variables: readonly string[] = ["notes folder"];
  protected readonly view: WritableSignal<MarkdownDocumentView> = signal(MarkdownDocumentView.Code);
  protected readonly shown: Signal<string> = computed(() => this.view() === MarkdownDocumentView.Code ? "the source" : "the preview");
}
