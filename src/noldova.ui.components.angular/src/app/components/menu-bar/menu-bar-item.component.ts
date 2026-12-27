/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { CdkMenuBar, CdkMenuItem } from "@angular/cdk/menu";
import { Component, ElementRef, type Signal, computed, effect, inject, input } from "@angular/core";

import "@noldova/context.core";

import { MenuAccessLabel } from "../../models/menu-access-label.js";
import { MenuAccessKeys } from "../../services/menu-access-keys.js";
import { MenuAccessKeysResources } from "../../services/menu-access-keys.resources.js";

@Component({
  selector: "button[nol-menu-bar-item]",
  templateUrl: "./menu-bar-item.component.html",
  styleUrl: "./menu-bar-item.component.css",
  hostDirectives: [{ directive: CdkMenuItem, inputs: ["cdkMenuItemDisabled: disabled"], outputs: ["cdkMenuItemTriggered: triggered"] }],
  host: {
    "(focus)": "bar.setActiveMenuItem(item)"
  }
})
export class MenuBarItemComponent {
  private readonly host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly hasLetter: Signal<boolean> = computed(() => !Object.isNull(this.accessLetter()));
  private showsShortcuts: boolean = false;

  protected readonly bar: CdkMenuBar = inject(CdkMenuBar);
  protected readonly item: CdkMenuItem = inject(CdkMenuItem, { self: true });
  protected readonly accessKeys: MenuAccessKeys = inject(MenuAccessKeys);
  protected readonly text: Signal<MenuAccessLabel> = computed(() => MenuAccessLabel.of(this.label(), this.accessLetter()));

  public readonly label = input.required<string>();
  public readonly accessLetter = input<string | null>(null);
  public readonly keyShortcuts = input<string | null>(null, { alias: "aria-keyshortcuts" });

  public constructor() {
    effect(() => this.item.typeaheadLabel = this.label());
    effect(() => this.showShortcuts());
    effect(onCleanup => {
      if (this.hasLetter())
        onCleanup(this.accessKeys.addLetter());
    });
  }

  // The app's own keys come as an input, so they never mix with the letter's key, also not in a prerendered page. An item that never had
  // either leaves the attribute alone, for an app that binds it itself.
  private showShortcuts(): void {
    const own = this.keyShortcuts();
    if (!this.hasLetter() && Object.isNull(own) && !this.showsShortcuts)
      return;
    this.showsShortcuts = true;
    const named = [own, this.accessKeys.shortcutOf(this.accessLetter())].filter(t => !Object.isNull(t));
    const keys = new Set(named.flatMap(t => t.split(MenuAccessKeysResources.keyShortcutSeparator)).filter(t => t !== String.empty));
    if (keys.size === 0)
      this.host.removeAttribute(MenuAccessKeysResources.keyShortcutsAttribute);
    else
      this.host.setAttribute(MenuAccessKeysResources.keyShortcutsAttribute, [...keys].join(MenuAccessKeysResources.keyShortcutSeparator));
  }
}
