/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DocsKey } from "../docs-key.js";

export class MarkdownEditorPageResources {
  public static readonly title: string = "Markdown editor";
  public static readonly componentName: string = "MarkdownEditorComponent";
  public static readonly markdownEditorTitle: string = "A note's text that must keep its variable, saved or cancelled";
  public static readonly keys: readonly DocsKey[] = [
    new DocsKey("Ctrl+Enter, Cmd+Enter", "Saves the text, in either view, unless it lacks a required variable."),
    new DocsKey("Escape", "Cancels."),
    new DocsKey("Tab", "Moves the focus from the view button to the field, then to Save and Cancel.")
  ];
  public static readonly roles: readonly string[] = [
    "The box is a group named by its label; the field is named with the label and Markdown.",
    "A field that lacks a required variable, or has its owner's error, is invalid and described by the field message under the box.",
    "The view button is named Show preview or Show code, and has no pressed state."
  ];
}
