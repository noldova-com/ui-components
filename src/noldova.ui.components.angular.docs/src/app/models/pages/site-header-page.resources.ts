/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DocsKey } from "../docs-key.js";

export class SiteHeaderPageResources {
  public static readonly title: string = "Site header";
  public static readonly componentName: string = "SiteHeaderComponent";
  public static readonly exampleTitle: string = "A documentation site's header, with its version, links, social links and Download";
  public static readonly keys: readonly DocsKey[] = [
    new DocsKey("Tab", "On a desktop window, follows the bar as it is drawn: the lockup, the links, the search, the theme switch, the social links, then Download; with the menu open, goes on through the menu in the order it is drawn."),
    new DocsKey("Enter", "Follows the focused link, or presses the focused button: the menu button opens the menu and moves the focus to its first link, and the search button opens the search and moves the focus to its field."),
    new DocsKey("Escape", "Closes the menu or the search and returns the focus to its button."),
    new DocsKey("Arrow Right", "In the theme switch, picks the next theme and moves the focus to it."),
    new DocsKey("Arrow Left", "In the theme switch, picks the previous theme and moves the focus to it.")
  ];
  public static readonly roles: readonly string[] = [
    "It is the page's banner landmark; its links are a navigation landmark named Site, and the current page's link is marked aria-current=\"page\".",
    "On a phone, the menu button is named Menu and says whether the menu is open and which element it controls; the search button, there when the site gives a search, is named Search and says the same of the search.",
    "The theme switch is a radio group named Theme, offering Light, Dark and System.",
    "Each social link is named by its label, which its tooltip shows; its icon, and Download's, are hidden from assistive technology."
  ];
}
