/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT, ElementRef, Injectable, type Signal, type WritableSignal, computed, inject, signal } from "@angular/core";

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
  private readonly isHeld: WritableSignal<boolean> = signal(false);
  private readonly isFocused: WritableSignal<boolean> = signal(false);
  private readonly pressedKeys: Set<string> = new Set();
  private listening: AbortController | null = null;
  private letterCount: number = 0;
  // Another key was down with Alt, so the letters stay away until Alt is pressed again.
  private isAltUsed: boolean = false;
  // The browser's :focus-visible leaves out a focus moved on Alt alone after a press of the mouse, so the last input counts too.
  private isKeyLast: boolean = false;

  public readonly isShown: Signal<boolean> = computed(() => this.isHeld() || this.isFocused());

  public shortcutOf(letter: string | null): string | null {
    return this.system.isApple || Object.isNull(letter) ? null : MenuAccessKeysResources.formatShortcut(letter);
  }

  // Counts an item that names a letter until the returned function is called. A bar without one listens to nothing.
  public addLetter(): () => void {
    this.letterCount++;
    if (this.letterCount === 1)
      this.start();
    return () => {
      this.letterCount--;
      if (this.letterCount === 0)
        this.stop();
    };
  }

  private start(): void {
    if (this.system.isApple || Object.isNull(this.window))
      return;
    this.listening = new AbortController();
    const options = { capture: true, signal: this.listening.signal };
    this.isKeyLast = false;
    this.window.addEventListener(DomResources.keydownEvent, t => this.press(t), options);
    this.window.addEventListener(MenuAccessKeysResources.keyupEvent, t => this.release(t), options);
    this.window.addEventListener(MenuAccessKeysResources.pointerdownEvent, () => this.isKeyLast = false, options);
    this.window.addEventListener(Resources.blurEvent, () => this.forgetKeys(), { signal: this.listening.signal });
    this.bar.addEventListener(MenuAccessKeysResources.focusinEvent, () => this.isFocused.set(this.isKeyLast || this.hasKeyboard()), options);
    this.bar.addEventListener(MenuAccessKeysResources.focusoutEvent, () => this.isFocused.set(false), options);
    this.isFocused.set(this.hasKeyboard());
  }

  private stop(): void {
    this.listening?.abort();
    this.forgetKeys();
    this.isFocused.set(false);
  }

  private forgetKeys(): void {
    this.pressedKeys.clear();
    this.isAltUsed = false;
    this.isHeld.set(false);
  }

  private hasKeyboard(): boolean {
    return !Object.isNull(this.bar.querySelector(MenuAccessKeysResources.keyboardFocusSelector));
  }

  private press(event: KeyboardEvent): void {
    this.isKeyLast = true;
    if (!MenuAccessKeysResources.modifierKeys.has(event.key)) {
      this.pressedKeys.add(event.code);
      this.isAltUsed = true;
    }
    else if (event.key === MenuAccessKeysResources.altKey && !event.repeat)
      this.isAltUsed = this.pressedKeys.size > 0;
    this.isHeld.set(this.isAltAlone(event, event.key === MenuAccessKeysResources.altKey || event.altKey));
  }

  private release(event: KeyboardEvent): void {
    if (MenuAccessKeysResources.modifierKeys.has(event.key))
      this.isHeld.set(this.isAltAlone(event, event.key !== MenuAccessKeysResources.altKey && event.altKey));
    else
      this.pressedKeys.delete(event.code);
  }

  private isAltAlone(event: KeyboardEvent, isAltHeld: boolean): boolean {
    return isAltHeld && !this.isAltUsed && !event.ctrlKey && !event.metaKey && !event.shiftKey;
  }
}
