/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Injectable, inject } from "@angular/core";

import "@noldova/context.core";

import { OverlayOriginsService } from "./overlay-origins.service.js";

@Injectable({ providedIn: "root" })
export class HoverPopoverTracker {
  private readonly origins: OverlayOriginsService = inject(OverlayOriginsService);
  private readonly panes: Map<HTMLElement, (trigger: HTMLElement) => void> = new Map();

  public track(pane: HTMLElement, owner: HTMLElement, dismiss: () => void): void {
    this.panes.set(pane, trigger => {
      if (!this.contains(pane, owner, trigger))
        dismiss();
    });
  }

  public release(pane: HTMLElement): void {
    this.panes.delete(pane);
  }

  public dismissOthers(trigger: HTMLElement): void {
    for (const dismissIfUnrelated of this.panes.values())
      dismissIfUnrelated(trigger);
  }

  private contains(pane: HTMLElement, owner: HTMLElement, trigger: HTMLElement): boolean {
    for (let at: Element | null = trigger; !Object.isNull(at); at = this.origins.originOf(at)) {
      if (pane.contains(at) || owner.contains(at))
        return true;
    }
    return false;
  }
}
