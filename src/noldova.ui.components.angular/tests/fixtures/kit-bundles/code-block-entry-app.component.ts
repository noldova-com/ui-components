/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { ClipboardWriter, CodeBlockComponent } from "@noldova/ui.components.angular/code-block";

import { BrowserClipboardWriter } from "./browser-clipboard-writer";

@Component({
  selector: "nol-code-block-entry-app",
  imports: [CodeBlockComponent],
  providers: [{ provide: ClipboardWriter, useClass: BrowserClipboardWriter }],
  template: `<nol-code-block code="const answer = 42;" language="typescript" />`
})
export class CodeBlockEntryAppComponent {}
