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
  private appShortcuts: string | null = null;
  private shownShortcuts: string | null = null;

  protected readonly bar: CdkMenuBar = inject(CdkMenuBar);
  protected readonly item: CdkMenuItem = inject(CdkMenuItem, { self: true });
  protected readonly accessKeys: MenuAccessKeys = inject(MenuAccessKeys);
  protected readonly text: Signal<MenuAccessLabel> = computed(() => MenuAccessLabel.of(this.label(), this.accessLetter()));

  public readonly label = input.required<string>();
  public readonly accessLetter = input<string | null>(null);

  public constructor() {
    effect(() => this.item.typeaheadLabel = this.label());
    effect(onCleanup => {
      if (this.hasLetter())
        onCleanup(this.accessKeys.addLetter());
    });
  }

  // The app may give the item shortcuts of its own, as an attribute or a binding, so the letter's key joins what stands there.
  protected ngDoCheck(): void {
    const current = this.host.getAttribute(MenuAccessKeysResources.keyShortcutsAttribute);
    if (current !== this.shownShortcuts)
      this.appShortcuts = current;
    const shortcuts = [this.appShortcuts, this.accessKeys.shortcutOf(this.accessLetter())].filter(t => !Object.isNull(t));
    this.shownShortcuts = shortcuts.length === 0 ? null : shortcuts.join(MenuAccessKeysResources.keyShortcutSeparator);
    if (Object.isNull(this.shownShortcuts))
      this.host.removeAttribute(MenuAccessKeysResources.keyShortcutsAttribute);
    else if (this.shownShortcuts !== current)
      this.host.setAttribute(MenuAccessKeysResources.keyShortcutsAttribute, this.shownShortcuts);
  }
}
