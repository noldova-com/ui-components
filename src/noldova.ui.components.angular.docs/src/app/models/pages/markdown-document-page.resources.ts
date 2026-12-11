/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DocsKey } from "../docs-key.js";

export class MarkdownDocumentPageResources {
  public static readonly title: string = "Markdown document";
  public static readonly componentName: string = "MarkdownDocumentComponent";
  public static readonly markdownDocumentTitle: string = "A note's text with a variable, its view bound to its owner";
  public static readonly keys: readonly DocsKey[] = [
    new DocsKey("Tab", "Moves the focus to Copy, then to the view button, which are one Tab stop in its toolbar."),
    new DocsKey("Enter, Space", "Copies the source, or switches the view, from the focused button.")
  ];
  public static readonly roles: readonly string[] = [
    "The document is a region named by its label.",
    "Its header's buttons are in a toolbar named Markdown actions; the view button is named Show preview or Show code, and has no pressed state.",
    "The preview is the kit's Markdown view, with its own roles."
  ];
}
