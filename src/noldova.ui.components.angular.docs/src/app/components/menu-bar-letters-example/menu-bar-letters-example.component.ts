/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type Signal, viewChildren } from "@angular/core";
import { MenuBarComponent, MenuBarItemComponent, MenuComponent, MenuItemComponent, MenuTriggerDirective } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-menu-bar-letters-example",
  imports: [MenuBarComponent, MenuBarItemComponent, MenuComponent, MenuItemComponent, MenuTriggerDirective],
  templateUrl: "./menu-bar-letters-example.component.html",
  styleUrl: "./menu-bar-letters-example.component.css",
  host: { "(document:keydown)": "openByLetter($event)" }
})
export class MenuBarLettersExampleComponent {
  private readonly items: Signal<readonly MenuBarItemComponent[]> = viewChildren(MenuBarItemComponent);
  private readonly triggers: Signal<readonly MenuTriggerDirective[]> = viewChildren(MenuTriggerDirective);

  protected openByLetter(event: KeyboardEvent): void {
    if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const index = this.items().findIndex(t => t.accessLetter() === event.key.toLowerCase());
    if (index < 0)
      return;
    event.preventDefault();
    this.triggers()[index]?.openFocusing("keyboard");
  }
}
