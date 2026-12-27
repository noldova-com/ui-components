/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { CdkMenuBar, CdkMenuItem } from "@angular/cdk/menu";
import { Component, type Signal, computed, effect, inject, input } from "@angular/core";

import "@noldova/context.core";

import { MenuAccessLabel } from "../../models/menu-access-label.js";
import { MenuAccessKeys } from "../../services/menu-access-keys.js";

@Component({
  selector: "button[nol-menu-bar-item]",
  templateUrl: "./menu-bar-item.component.html",
  styleUrl: "./menu-bar-item.component.css",
  hostDirectives: [{ directive: CdkMenuItem, inputs: ["cdkMenuItemDisabled: disabled"], outputs: ["cdkMenuItemTriggered: triggered"] }],
  host: {
    "[attr.aria-keyshortcuts]": "accessKeys.shortcutOf(accessLetter())",
    "(focus)": "bar.setActiveMenuItem(item)"
  }
})
export class MenuBarItemComponent {
  protected readonly bar: CdkMenuBar = inject(CdkMenuBar);
  protected readonly item: CdkMenuItem = inject(CdkMenuItem, { self: true });
  protected readonly accessKeys: MenuAccessKeys = inject(MenuAccessKeys);
  protected readonly text: Signal<MenuAccessLabel> = computed(() => MenuAccessLabel.of(this.label(), this.accessLetter()));

  public readonly label = input.required<string>();
  public readonly accessLetter = input<string | null>(null);

  public constructor() {
    effect(() => this.item.typeaheadLabel = this.label());
    effect(() => {
      if (!Object.isNull(this.accessLetter()))
        this.accessKeys.listen();
    });
  }
}
