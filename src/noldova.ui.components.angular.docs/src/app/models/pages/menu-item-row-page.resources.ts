/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DocsKey } from "../docs-key.js";

export class MenuItemRowPageResources {
  public static readonly title: string = "Menu row with actions";
  public static readonly componentName: string = "MenuItemRowComponent";
  public static readonly menuItemRowActionsTitle: string = "Folders with their actions at each row's end, the first with a note";
  public static readonly keys: readonly DocsKey[] = [
    new DocsKey("Arrow Down", "Moves from the row to its first action, on to the next one, and from the last to the next row."),
    new DocsKey("Arrow Up", "Moves back the same way."),
    new DocsKey("Arrow Right", "Moves from the row to its first action and on to the next one; on a row that opens a submenu, opens it."),
    new DocsKey("Arrow Left", "Moves back to the previous action, and from the first one to the row."),
    new DocsKey("Enter", "Runs the row or the action that has the focus, and closes the menu."),
    new DocsKey("Space", "Runs it as Enter does.")
  ];
  public static readonly roles: readonly string[] = [
    "The row and each of its actions are menu items of their own, side by side: each is a native button with the menuitem role, and an action is named by its label.",
    "A disabled action is marked aria-disabled: the arrow keys still reach it, and it runs nothing."
  ];
}
