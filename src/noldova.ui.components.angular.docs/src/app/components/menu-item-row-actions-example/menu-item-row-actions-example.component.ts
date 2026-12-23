/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { IconButtonComponent, MenuComponent, MenuItemActionDirective, MenuItemComponent, MenuItemRowComponent, TooltipDirective } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-menu-item-row-actions-example",
  imports: [IconButtonComponent, MenuComponent, MenuItemActionDirective, MenuItemComponent, MenuItemRowComponent, TooltipDirective],
  templateUrl: "./menu-item-row-actions-example.component.html",
  styleUrl: "./menu-item-row-actions-example.component.css"
})
export class MenuItemRowActionsExampleComponent {
  protected readonly chosen: WritableSignal<string> = signal("Nothing yet");
}
