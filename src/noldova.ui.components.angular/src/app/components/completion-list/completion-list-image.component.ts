/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, ElementRef, type Signal, type WritableSignal, afterRenderEffect, input, linkedSignal, viewChild } from "@angular/core";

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
  private readonly picture: Signal<ElementRef<HTMLImageElement>> = viewChild.required<ElementRef<HTMLImageElement>>("picture");
  protected readonly isLoaded: WritableSignal<boolean> = linkedSignal({ source: () => this.source(), computation: () => false });

  public readonly source = input.required<string>();
  public readonly glyph = input<IconName | null>(null);

  // The load event comes a task later even for a picture the browser already holds, and a row that moved would show its icon for a frame until then.
  public constructor() {
    afterRenderEffect(() => {
      this.source();
      const { complete, naturalWidth }: HTMLImageElement = this.picture().nativeElement;
      if (complete && naturalWidth > 0)
        this.isLoaded.set(true);
    });
  }
}
