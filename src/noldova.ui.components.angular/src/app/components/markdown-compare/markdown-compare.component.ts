/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, ViewEncapsulation, input, output } from "@angular/core";

import { MarkdownDocumentComponent } from "../markdown-document/markdown-document.component.js";
import { MarkdownDocumentResources } from "../markdown-document/markdown-document.resources.js";

@Component({
  selector: "nol-markdown-compare",
  imports: [MarkdownDocumentComponent],
  templateUrl: "./markdown-compare.component.html",
  styleUrl: "./markdown-compare.component.css",
  encapsulation: ViewEncapsulation.None,
  host: {
    "class": "nol-markdown-compare"
  }
})
export class MarkdownCompareComponent {
  public readonly before = input.required<string>();
  public readonly after = input.required<string>();
  public readonly beforeTitle = input.required<string>();
  public readonly afterTitle = input.required<string>();
  public readonly markFrom = input<string | null>(null);
  public readonly maxLines = input<number>(MarkdownDocumentResources.defaultMaxLines);
  public readonly variables = input<readonly string[]>([]);
  public readonly linkActivate = output<string>();
}
