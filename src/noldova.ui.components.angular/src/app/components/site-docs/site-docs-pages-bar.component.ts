/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, ElementRef, type Signal, input, model, viewChild } from "@angular/core";

import { ButtonVariant } from "../../enums/button-variant.js";
import { ButtonComponent } from "../button/button.component.js";
import { SiteDocsResources } from "./site-docs.resources.js";

@Component({
  selector: "nol-site-docs-pages-bar",
  host: {
    class: "nol-site-docs-pages-bar"
  },
  imports: [ButtonComponent],
  templateUrl: "./site-docs-pages-bar.component.html",
  styleUrl: "./site-docs-pages-bar.component.css"
})
export class SiteDocsPagesBarComponent {
  private readonly button: Signal<ElementRef<HTMLButtonElement>> = viewChild.required("button", { read: ElementRef });

  protected readonly partResources: typeof SiteDocsResources = SiteDocsResources;
  protected readonly variants: typeof ButtonVariant = ButtonVariant;

  public readonly controls = input.required<string>();
  public readonly open = model<boolean>(false);

  public focus(): void {
    this.button().nativeElement.focus();
  }

  protected toggle(): void {
    this.open.update(t => !t);
  }
}
