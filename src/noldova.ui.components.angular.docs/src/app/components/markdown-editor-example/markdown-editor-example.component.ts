/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { MarkdownEditorComponent } from "@noldova/ui.components.angular/markdown";

@Component({
  selector: "nol-docs-markdown-editor-example",
  imports: [MarkdownEditorComponent],
  templateUrl: "./markdown-editor-example.component.html",
  styleUrl: "./markdown-editor-example.component.css"
})
export class MarkdownEditorExampleComponent {
  protected readonly kept: WritableSignal<string> = signal("Keep your notes in {notes folder}.");
  protected readonly draft: WritableSignal<string> = signal(this.kept());
  protected readonly required: readonly string[] = ["notes folder"];

  protected save(text: string): void {
    this.kept.set(text);
  }

  protected cancel(): void {
    this.draft.set(this.kept());
  }
}
