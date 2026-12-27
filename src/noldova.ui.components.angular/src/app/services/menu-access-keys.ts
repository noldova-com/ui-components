/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT, DestroyRef, ElementRef, Injectable, type Signal, type WritableSignal, computed, inject, signal } from "@angular/core";

import "@noldova/context.core";

import { DomResources } from "../../dom-resources.js";
import { Resources } from "../../resources.js";
import { BrowserSystem } from "./browser-system.js";
import { MenuAccessKeysResources } from "./menu-access-keys.resources.js";

@Injectable()
export class MenuAccessKeys {
  private readonly window: Window | null = inject(DOCUMENT).defaultView;
  private readonly bar: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly system: BrowserSystem = inject(BrowserSystem);
  private readonly listening: AbortController = new AbortController();
  private readonly isHeld: WritableSignal<boolean> = signal(false);
  private readonly isFocused: WritableSignal<boolean> = signal(false);
  private isListening: boolean = false;

  public readonly isShown: Signal<boolean> = computed(() => this.isHeld() || this.isFocused());

  public constructor() {
    inject(DestroyRef).onDestroy(() => this.listening.abort());
  }

  public shortcutOf(letter: string | null): string | null {
    return this.system.isApple || Object.isNull(letter) ? null : MenuAccessKeysResources.formatShortcut(letter);
  }

  // A bar whose items name no access key listens to nothing.
  public listen(): void {
    if (this.isListening || this.system.isApple || Object.isNull(this.window))
      return;
    this.isListening = true;
    const options = { capture: true, signal: this.listening.signal };
    this.window.addEventListener(DomResources.keydownEvent, t => this.press(t), options);
    this.window.addEventListener(MenuAccessKeysResources.keyupEvent, t => this.release(t), options);
    this.window.addEventListener(Resources.blurEvent, () => this.isHeld.set(false), { signal: this.listening.signal });
    this.bar.addEventListener(MenuAccessKeysResources.focusinEvent, () => this.isFocused.set(this.hasKeyboard()), options);
    this.bar.addEventListener(MenuAccessKeysResources.focusoutEvent, () => this.isFocused.set(false), options);
  }

  private hasKeyboard(): boolean {
    return !Object.isNull(this.bar.querySelector(MenuAccessKeysResources.keyboardFocusSelector));
  }

  private press(event: KeyboardEvent): void {
    this.isHeld.set(MenuAccessKeysResources.modifierKeys.has(event.key) && this.isAltAlone(event, event.key === MenuAccessKeysResources.altKey || event.altKey));
  }

  private release(event: KeyboardEvent): void {
    if (MenuAccessKeysResources.modifierKeys.has(event.key))
      this.isHeld.set(this.isAltAlone(event, event.key !== MenuAccessKeysResources.altKey && event.altKey));
  }

  private isAltAlone(event: KeyboardEvent, isAltHeld: boolean): boolean {
    return isAltHeld && !event.ctrlKey && !event.metaKey && !event.shiftKey;
  }
}
