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

  public constructor() {
    inject(DestroyRef).onDestroy(() => this.listening?.abort());
  }

  public shortcutOf(letter: string | null): string | null {
    return this.system.isApple || Object.isNull(letter) ? null : MenuAccessKeysResources.formatShortcut(letter);
  }

  // Counts an item that names a letter until the returned function is called. A bar without one listens to nothing once the keyboard is off it:
  // until then only the listeners know that it is, for a letter that comes back.
  public addLetter(): () => void {
    this.letterCount++;
    if (this.letterCount === 1)
      this.start();
    return () => {
      this.letterCount--;
      this.stopUnused();
    };
  }

  private start(): void {
    if (this.system.isApple || Object.isNull(this.window) || !Object.isNull(this.listening))
      return;
    this.listening = new AbortController();
    const options = { capture: true, signal: this.listening.signal };
    this.isKeyLast = false;
    this.window.addEventListener(DomResources.keydownEvent, t => this.press(t), options);
    this.window.addEventListener(MenuAccessKeysResources.keyupEvent, t => this.release(t), options);
    this.window.addEventListener(MenuAccessKeysResources.pointerdownEvent, t => this.point(t), options);
    this.window.addEventListener(Resources.blurEvent, () => this.forgetKeys(), { signal: this.listening.signal });
    this.bar.addEventListener(MenuAccessKeysResources.focusinEvent, () => this.isFocused.set(this.isKeyLast || this.hasKeyboard()), options);
    this.bar.addEventListener(MenuAccessKeysResources.focusoutEvent, () => this.leave(), options);
    this.isFocused.set(this.hasKeyboard());
  }

  private stopUnused(): void {
    if (this.letterCount > 0 || this.isFocused())
      return;
    this.listening?.abort();
    this.listening = null;
    this.forgetKeys();
  }

  private leave(): void {
    this.isFocused.set(false);
    this.stopUnused();
  }

  // A press on the item that has the focus moves no focus, yet hands the bar to the mouse, as a key hands it back.
  private point(event: Event): void {
    this.isKeyLast = false;
    if (event.composedPath().includes(this.bar))
      this.leave();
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
    if (this.bar.matches(MenuAccessKeysResources.focusWithinSelector))
      this.isFocused.set(true);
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
