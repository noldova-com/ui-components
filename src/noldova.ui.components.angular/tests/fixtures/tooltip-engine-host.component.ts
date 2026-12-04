/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";

import { TooltipEngineAnchorComponent } from "./tooltip-engine-anchor.component";

// A button before two engine anchors.
@Component({
  imports: [TooltipEngineAnchorComponent],
  template: `<button type="button" class="before">Before</button><button engineAnchor class="first"></button><button engineAnchor class="second"></button>`
})
export class TooltipEngineHostComponent {
}
