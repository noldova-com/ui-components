/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { CheckboxComponent, FieldMessageComponent, FieldMessageKind } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-checkbox-described-example",
  imports: [CheckboxComponent, FieldMessageComponent],
  templateUrl: "./checkbox-described-example.component.html",
  styleUrl: "./checkbox-described-example.component.css"
})
export class CheckboxDescribedExampleComponent {
  protected readonly kinds: typeof FieldMessageKind = FieldMessageKind;
  protected readonly signsCommits: WritableSignal<boolean> = signal(true);
}
