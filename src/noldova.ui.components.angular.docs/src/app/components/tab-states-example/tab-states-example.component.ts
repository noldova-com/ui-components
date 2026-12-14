/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { TabComponent, TabMarker, TabMarkerPlacement, TabMarkerTone, TooltipDirective } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-tab-states-example",
  imports: [TabComponent, TooltipDirective],
  templateUrl: "./tab-states-example.component.html",
  styleUrl: "./tab-states-example.component.css"
})
export class TabStatesExampleComponent {
  protected readonly unsaved: TabMarker = new TabMarker(null, "Unsaved changes", TabMarkerTone.Accent, TabMarkerPlacement.Close);
}
