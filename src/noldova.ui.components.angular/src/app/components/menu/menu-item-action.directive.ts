/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { CdkMenuItem } from "@angular/cdk/menu";
import { Directive, effect, inject } from "@angular/core";

import { IconButtonComponent } from "../icon-button/icon-button.component.js";

@Directive({
  selector: "button[nol-icon-button][nolMenuItemAction]",
  hostDirectives: [{ directive: CdkMenuItem, inputs: ["cdkMenuItemDisabled: disabled"], outputs: ["cdkMenuItemTriggered: triggered"] }],
  host: { "class": "nol-menu-item-action" }
})
export class MenuItemActionDirective {
  public constructor() {
    const item = inject(CdkMenuItem, { self: true });
    const button = inject(IconButtonComponent, { self: true });
    effect(() => item.typeaheadLabel = button.label());
  }
}
