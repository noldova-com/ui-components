/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { ButtonComponent, ButtonVariant, MenuComponent, MenuItemComponent, MenuNoteComponent, MenuTriggerDirective } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-menu-note-alone-example",
  imports: [ButtonComponent, MenuComponent, MenuItemComponent, MenuNoteComponent, MenuTriggerDirective],
  templateUrl: "./menu-note-alone-example.component.html",
  styleUrl: "./menu-note-alone-example.component.css"
})
export class MenuNoteAloneExampleComponent {
  protected readonly variants: typeof ButtonVariant = ButtonVariant;
  protected readonly files: WritableSignal<readonly string[]> = signal([]);
}
