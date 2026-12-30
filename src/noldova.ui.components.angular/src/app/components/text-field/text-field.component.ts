/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, ElementRef, Injector, afterEveryRender, afterNextRender, inject, input } from "@angular/core";

import { DomResources } from "../../../dom-resources.js";
import { DomType } from "../../models/dom-type.js";
import { FieldKerning } from "../../models/field-kerning.js";

@Component({
  selector: "input[nol-text-field], textarea[nol-text-field]",
  templateUrl: "./text-field.component.html",
  styleUrl: "./text-field.component.css",
  host: {
    "class": "nol-text-field",
    "[class.nol-text-field-quiet]": "quiet()",
    "[class.nol-text-field-large]": "large()"
  }
})
export class TextFieldComponent {
  private readonly injector: Injector = inject(Injector);

  public readonly large = input<boolean>(false);
  public readonly quiet = input<boolean>(false);

  public constructor() {
    const field = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      if (DomType.is(field, HTMLTextAreaElement))
        this.followText(field);
    });
  }

  // The app can set the text without an event, so each render looks too.
  private followText(field: HTMLTextAreaElement): void {
    const kerning = new FieldKerning(field);
    const follow = (): void => void kerning.follow(field.value);
    field.addEventListener(DomResources.beforeInputEvent, t => {
      if (kerning.expect(t))
        afterNextRender({ write: follow }, { injector: this.injector });
    });
    field.addEventListener(DomResources.inputEvent, follow);
    afterEveryRender({ write: follow }, { injector: this.injector });
  }
}
