/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";

import { ConfigurationTableDetailsDirective } from "../../src/app/components/configuration-table/configuration-table-details.directive";
import { ConfigurationTableFillDirective } from "../../src/app/components/configuration-table/configuration-table-fill.directive";
import { ConfigurationTableComponent } from "../../src/app/components/configuration-table/configuration-table.component";
import { ConfigurationTableDirective } from "../../src/app/components/configuration-table/configuration-table.directive";

@Component({
  imports: [ConfigurationTableComponent, ConfigurationTableDetailsDirective, ConfigurationTableDirective, ConfigurationTableFillDirective],
  template: `
    <nol-configuration-table [style.width]="width()" label="Templates">
      <table nolConfigurationTable>
        <thead>
          <tr><th scope="col">Name</th><th scope="col" nolConfigurationTableFill>Used for</th><th scope="col">State</th></tr>
        </thead>
        <tbody>
          <tr class="above"><td>Daily note</td><td nolConfigurationTableFill>Every morning</td><td>Default</td></tr>
          <tr class="open"><td>Weekly note</td><td nolConfigurationTableFill>Mondays</td><td>Edited</td></tr>
          @if (isOpen()) {
            <tr class="details" nolConfigurationTableDetails><td colspan="3"><p>{{ details() }}</p></td></tr>
          }
          <tr class="below"><td>Trip</td><td nolConfigurationTableFill>Before a journey</td><td>Default</td></tr>
        </tbody>
      </table>
    </nol-configuration-table>
  `
})
export class ConfigurationTableDetailsHostComponent {
  public readonly width = signal("40rem");
  public readonly isOpen = signal(true);
  public readonly details = signal("Goals first, then what is left from last week, then a line for each day with its one most important thing, so the week fits on a page.");
}
