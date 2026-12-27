/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, DestroyRef, ElementRef, afterNextRender, inject } from "@angular/core";

import "@noldova/context.core";

import type { IResizeObservers } from "../../interfaces/i-resize-observers.js";
import { ResizeTokens } from "../../models/resize-tokens.js";
import { FollowingResizeObserver } from "../../services/following-resize-observer.js";
import { LayerMoves } from "../../services/layer-moves.js";
import { MenuResources } from "./menu.resources.js";

@Component({
  selector: "nol-menu-separator",
  templateUrl: "./menu-separator.component.html",
  styleUrl: "./menu-separator.component.css",
  host: {
    "role": "separator"
  }
})
export class MenuSeparatorComponent {
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly observers: IResizeObservers = inject(ResizeTokens.observers);
  private readonly moves: LayerMoves = inject(LayerMoves);

  public constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const menu = this.host.parentElement;
      if (Object.isNull(menu))
        return;
      // A row that is shown or hidden changes its size, whatever hides it, and the observers tell it before the next paint.
      const sizes = new FollowingResizeObserver(this.observers, this.moves, menu, () => this.place(menu));
      const watch = (): void => {
        this.place(menu);
        sizes.clear();
        for (const row of menu.children)
          if (!row.matches(MenuResources.menuSeparatorSelector))
            sizes.observe(row);
      };
      const rows = new MutationObserver(watch);
      rows.observe(menu, { childList: true });
      watch();
      destroyRef.onDestroy(() => {
        rows.disconnect();
        sizes.end();
      });
    });
  }

  // The first separator after a row that shows parts it from the next row that shows; every other one is stray.
  private place(menu: HTMLElement): void {
    const all = [...menu.children].filter(t => t.matches(MenuResources.menuSeparatorSelector) || getComputedStyle(t).display !== MenuResources.noDisplay);
    const at = all.indexOf(this.host);
    const before = all[at - 1];
    const isParting = !Object.isUndefined(before) && !before.matches(MenuResources.menuSeparatorSelector)
      && all.slice(at).some(t => !t.matches(MenuResources.menuSeparatorSelector));
    this.host.classList.toggle(MenuResources.menuSeparatorStrayClass, !isParting);
  }
}
