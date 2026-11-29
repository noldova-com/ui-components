/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { SectionHeaderCaretPosition, SectionHeaderComponent, SectionHeaderDetailDirective } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-section-header-detail-example",
  imports: [SectionHeaderComponent, SectionHeaderDetailDirective],
  templateUrl: "./section-header-detail-example.component.html",
  styleUrl: "./section-header-detail-example.component.css"
})
export class SectionHeaderDetailExampleComponent {
  protected readonly caretPosition: typeof SectionHeaderCaretPosition = SectionHeaderCaretPosition;
  protected readonly isOpen: WritableSignal<boolean> = signal(true);
  protected readonly tags: readonly string[] = ["v1.2.0", "v1.1.0", "v1.0.0"];
  protected readonly remotes: readonly string[] = ["origin", "upstream"];
}
