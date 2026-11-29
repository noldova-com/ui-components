/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { IconButtonComponent, SectionHeaderActionDirective, SectionHeaderComponent } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-section-header-shown-action-example",
  imports: [IconButtonComponent, SectionHeaderActionDirective, SectionHeaderComponent],
  templateUrl: "./section-header-shown-action-example.component.html",
  styleUrl: "./section-header-shown-action-example.component.css"
})
export class SectionHeaderShownActionExampleComponent {
  protected readonly workspaces: WritableSignal<readonly string[]> = signal(["Website", "Release notes"]);

  protected add(): void {
    this.workspaces.update(t => [...t, `Workspace ${t.length + 1}`]);
  }
}
