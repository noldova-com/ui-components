/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

export class MenuAccessKeysResources {
  public static readonly altKey: string = "Alt";
  public static readonly modifierKeys: ReadonlySet<string> = new Set([MenuAccessKeysResources.altKey, "Control", "Meta", "Shift"]);
  public static readonly keyShortcutsAttribute: string = "aria-keyshortcuts";
  public static readonly keyShortcutSeparator: string = " ";
  public static readonly keyupEvent: "keyup" = "keyup";
  public static readonly pointerdownEvent: "pointerdown" = "pointerdown";
  public static readonly focusinEvent: "focusin" = "focusin";
  public static readonly focusoutEvent: "focusout" = "focusout";
  public static readonly focusWithinSelector: string = ":focus-within";
  public static readonly keyboardFocusSelector: string = ":focus-visible";

  public static formatShortcut(letter: string): string {
    return `Alt+${letter.toUpperCase()}`;
  }
}
