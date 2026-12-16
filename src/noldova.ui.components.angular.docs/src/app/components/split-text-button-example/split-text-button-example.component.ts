/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { IconButtonComponent, MenuComponent, MenuItemComponent, SplitTextButtonComponent } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-split-text-button-example",
  imports: [IconButtonComponent, MenuComponent, MenuItemComponent, SplitTextButtonComponent],
  templateUrl: "./split-text-button-example.component.html",
  styleUrl: "./split-text-button-example.component.css"
})
export class SplitTextButtonExampleComponent {}
