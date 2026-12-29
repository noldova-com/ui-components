/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { ButtonComponent, ButtonVariant, MenuComponent, MenuItemComponent, MenuSeparatorComponent, MenuTriggerDirective } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-menu-item-kept-open-example",
  imports: [ButtonComponent, MenuComponent, MenuItemComponent, MenuSeparatorComponent, MenuTriggerDirective],
  templateUrl: "./menu-item-kept-open-example.component.html",
  styleUrl: "./menu-item-kept-open-example.component.css"
})
export class MenuItemKeptOpenExampleComponent {
  protected readonly variants: typeof ButtonVariant = ButtonVariant;
  protected readonly hasPictures: WritableSignal<boolean> = signal(true);
  protected readonly chosen: WritableSignal<string> = signal("Nothing yet");
}
