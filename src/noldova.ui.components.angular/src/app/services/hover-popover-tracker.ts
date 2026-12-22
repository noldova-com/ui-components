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
  private readonly panes: Map<HTMLElement, () => void> = new Map();

  public track(pane: HTMLElement, dismiss: () => void): void {
    this.panes.set(pane, dismiss);
  }

  public release(pane: HTMLElement): void {
    this.panes.delete(pane);
  }

  public dismissOthers(trigger: HTMLElement): void {
    for (const [pane, dismiss] of this.panes) {
      if (!this.contains(pane, trigger))
        dismiss();
    }
  }

  private contains(pane: HTMLElement, trigger: HTMLElement): boolean {
    for (let at: Element | null = trigger; !Object.isNull(at); at = this.origins.originOf(at)) {
      if (pane.contains(at))
        return true;
    }
    return false;
  }
}
