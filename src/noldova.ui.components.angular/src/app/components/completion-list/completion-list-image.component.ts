/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, input, linkedSignal } from "@angular/core";

import type { IconName } from "../../models/icon-name.js";

@Component({
  selector: "nol-completion-list-image",
  templateUrl: "./completion-list-image.component.html",
  styleUrl: "./completion-list-image.component.css",
  host: {
    "class": "nol-completion-image",
    "aria-hidden": "true",
    "[class.nol-completion-image-loaded]": "isLoaded()"
  }
})
export class CompletionListImageComponent {
  protected readonly isLoaded: WritableSignal<boolean> = linkedSignal({ source: () => this.source(), computation: () => false });

  public readonly source = input.required<string>();
  public readonly glyph = input<IconName | null>(null);
}
