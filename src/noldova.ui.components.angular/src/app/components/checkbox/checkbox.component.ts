/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, Injector, inject, input, output } from "@angular/core";

import { DomResources } from "../../../dom-resources.js";
import { DomType } from "../../models/dom-type.js";
import { OwnedCheck } from "../../models/owned-check.js";

@Component({
  selector: "nol-checkbox",
  templateUrl: "./checkbox.component.html",
  styleUrl: "./checkbox.component.css",
  host: {
    "class": "nol-checkbox"
  }
})
export class CheckboxComponent {
  private readonly injector: Injector = inject(Injector);
  protected readonly domResources: typeof DomResources = DomResources;

  public readonly checked = input<boolean>(false);
  public readonly disabled = input<boolean>(false);
  public readonly label = input<string | null>(null);
  public readonly describedBy = input<string | null>(null);
  public readonly checkedChange = output<boolean>();

  protected refuse(event: Event): void {
    if (this.disabled())
      event.preventDefault();
  }

  protected toggle(event: Event): void {
    if (DomType.is(event.target, HTMLInputElement))
      OwnedCheck.ask(event.target, this.checked, this.checkedChange, this.injector);
  }
}
