/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DocsKey } from "../docs-key.js";

export class MenuNotePageResources {
  public static readonly title: string = "Menu note";
  public static readonly componentName: string = "MenuNoteComponent";
  public static readonly menuNoteRowsTitle: string = "Under the rows it explains";
  public static readonly menuNoteAloneTitle: string = "Alone, while there is nothing to choose";
  public static readonly keys: readonly DocsKey[] = [
    new DocsKey("Arrow Down", "Passes over the note to the next row: a note takes no focus."),
    new DocsKey("Arrow Up", "Passes over the note to the previous row."),
    new DocsKey("Escape", "Closes the menu, also when it holds only a note.")
  ];
  public static readonly roles: readonly string[] = [
    "Use a note for one or two short sentences that the rows can't say, such as what a choice does; for a word about one row, use the row's note or description.",
    "A note describes its menu, through the menu's aria-describedby, so a screen reader reads it as the menu takes the focus.",
    "It is no menu item: the arrow keys, Home, End and type-ahead never stop on it, and a click on it does nothing.",
    "A menu that opens with a note and no rows takes the focus itself, so the note is read and Escape closes the menu.",
    "It never makes the menu wider than its rows and minWidth ask for; the text wraps."
  ];
}
