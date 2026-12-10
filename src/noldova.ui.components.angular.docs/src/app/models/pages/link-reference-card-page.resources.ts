/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DocsKey } from "../docs-key.js";

export class LinkReferenceCardPageResources {
  public static readonly title: string = "Link reference card";
  public static readonly componentName: string = "LinkReferenceCardComponent";
  public static readonly linkReferenceCardMessageTitle: string = "A pull request under a message";
  public static readonly keys: readonly DocsKey[] = [
    new DocsKey("Tab", "Moves the focus through the card's links, in reading order."),
    new DocsKey("Enter", "Opens the focused link, which the card emits from linkActivate."),
    new DocsKey("Shift+F10", "Asks the focused link's menu, which the card emits from linkMenu; so does the ContextMenu key.")
  ];
  public static readonly roles: readonly string[] = [
    "The card's parts that have an address are links of their own, such as its title and its place.",
    "The comments pill's glyph is hidden from assistive technology; its count is read.",
    "The app handles each link the card emits; the card draws itself on the raised surface, never wider than its container."
  ];
}
