/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { ClipboardWriter, SiteCodeBlockComponent } from "@noldova/ui.components.angular/site/code-block";

import { BrowserClipboardWriter } from "./browser-clipboard-writer";

@Component({
  selector: "nol-site-code-block-app",
  imports: [SiteCodeBlockComponent],
  providers: [{ provide: ClipboardWriter, useClass: BrowserClipboardWriter }],
  template: `<nol-site-code-block code="const answer = 42;" language="typescript" />`
})
export class SiteCodeBlockAppComponent {}
