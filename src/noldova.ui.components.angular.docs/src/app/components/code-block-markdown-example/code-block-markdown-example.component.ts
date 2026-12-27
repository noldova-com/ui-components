/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { CodeBlockComponent } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-code-block-markdown-example",
  imports: [CodeBlockComponent],
  templateUrl: "./code-block-markdown-example.component.html",
  styleUrl: "./code-block-markdown-example.component.css"
})
export class CodeBlockMarkdownExampleComponent {
  protected readonly code: string = [
    "## Before you start",
    "",
    "Run `npm install`, then read the [guide](https://example.com/guide).",
    "",
    "- Keep the **notes** you make.",
    "- Leave the *drafts* where they are.",
    "",
    "1. Open the project.",
    "2. ~~Save it.~~ It saves itself."
  ].join("\n");
}
