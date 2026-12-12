/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { ColorChooserComponent, ColorChooserInherited } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-color-chooser-inherited-example",
  imports: [ColorChooserComponent],
  templateUrl: "./color-chooser-inherited-example.component.html",
  styleUrl: "./color-chooser-inherited-example.component.css"
})
export class ColorChooserInheritedExampleComponent {
  protected readonly typeColor: ColorChooserInherited = new ColorChooserInherited("Team's color", "teal", "groups");
  protected readonly color: WritableSignal<string | null> = signal(null);
}
