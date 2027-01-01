/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type Signal, type WritableSignal, computed, signal } from "@angular/core";
import { ButtonComponent, ButtonVariant, TabButton, TabComponent, TabMarker, TabMarkerPlacement, TabMarkerTone, TooltipDirective } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-tab-states-example",
  imports: [ButtonComponent, TabComponent, TooltipDirective],
  templateUrl: "./tab-states-example.component.html",
  styleUrl: "./tab-states-example.component.css"
})
export class TabStatesExampleComponent {
  protected readonly secondary: ButtonVariant = ButtonVariant.Secondary;
  protected readonly muted: WritableSignal<boolean> = signal(false);
  protected readonly button: Signal<TabButton> = computed(() => this.muted() ? new TabButton("volume_off", "Unmute tab", "muted") : new TabButton("volume_up", "Mute tab", "playing sound"));
  protected readonly unsaved: TabMarker = new TabMarker(null, "Unsaved changes", TabMarkerTone.Accent, TabMarkerPlacement.Close);

  protected toggle(): void {
    this.muted.update(t => !t);
  }
}
