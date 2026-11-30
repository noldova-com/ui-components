/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { TabComponent, TabMarker, TabMarkerPlacement, TabMarkerTone } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-tab-states-example",
  imports: [TabComponent],
  templateUrl: "./tab-states-example.component.html",
  styleUrl: "./tab-states-example.component.css"
})
export class TabStatesExampleComponent {
  protected readonly unsaved: TabMarker = new TabMarker("fiber_manual_record", "Unsaved changes", TabMarkerTone.Neutral, TabMarkerPlacement.Close);
}
