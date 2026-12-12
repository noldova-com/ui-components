/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { MarkdownCompareComponent } from "@noldova/ui.components.angular/markdown";

@Component({
  selector: "nol-docs-markdown-compare-example",
  imports: [MarkdownCompareComponent],
  templateUrl: "./markdown-compare-example.component.html",
  styleUrl: "./markdown-compare-example.component.css"
})
export class MarkdownCompareExampleComponent {
  protected readonly mine: string = "Keep notes in {notes folder}, and nothing else.";
  protected readonly earlier: string = "Keep notes in {notes folder}.\n\n- Write there freely.";
  protected readonly next: string = "Keep notes and probes in {notes folder}.\n\n- Write there freely.\n- It goes with the chat.";
  protected readonly variables: readonly string[] = ["notes folder"];
}
