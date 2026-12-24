/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type Signal, ViewEncapsulation, computed, input } from "@angular/core";
import "@noldova/context.core";

@Component({
  selector: "th[nolConfigurationTableRowActions], td[nolConfigurationTableRowActions]",
  templateUrl: "./configuration-table-row-actions.component.html",
  encapsulation: ViewEncapsulation.None,
  host: {
    "class": "nol-configuration-table-row-actions",
    "[attr.aria-label]": "label()"
  }
})
export class ConfigurationTableRowActionsComponent {
  protected readonly label: Signal<string | null> = computed(() => String.isNullOrEmpty(this.name()) ? null : this.name());
  public readonly name = input<string>(String.empty, { alias: "nolConfigurationTableRowActions" });
}
