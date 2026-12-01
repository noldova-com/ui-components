/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DocsKey } from "../docs-key.js";

export class AddressBarPageResources {
  public static readonly title: string = "Address bar";
  public static readonly componentName: string = "AddressBarComponent";
  public static readonly addressBarFoldersTitle: string = "Folders, their children, recent locations and a path that isn't there";
  public static readonly keys: readonly DocsKey[] = [
    new DocsKey("Tab", "Moves the focus to the current segment, or past the bar; while editing with a choice active, completes it into the field."),
    new DocsKey("Arrow Left", "On the segments, moves the focus to the previous segment or chevron."),
    new DocsKey("Arrow Right", "On the segments, moves the focus to the next segment or chevron."),
    new DocsKey("Home", "On the segments, moves the focus to the first one."),
    new DocsKey("End", "On the segments, moves the focus to the current one."),
    new DocsKey("Enter", "On a segment, goes to it; on a chevron, opens its menu; while editing, goes to the active choice or to the typed path, with the focus on the current segment unless keepsFocus is false."),
    new DocsKey("Arrow Down", "On a chevron, opens its menu; while editing, opens the list or makes the next choice active."),
    new DocsKey("Arrow Up", "While editing, makes the previous choice active."),
    new DocsKey("Delete", "While editing, removes the active recent location."),
    new DocsKey("Escape", "While editing, closes the list, then puts the segments back with the focus on the current one unless keepsFocus is false.")
  ];
  public static readonly roles: readonly string[] = [
    "At rest the bar is a toolbar named by its label, of a button per segment, the current one marked aria-current=\"location\", and a chevron button between each two, named for the folder whose children its menu lists.",
    "While editing, the field is a combobox named by the label, which controls the completion list and follows its active option with aria-activedescendant.",
    "Recent locations sit in a group named Recent; each is described as one Delete removes, and its Remove button, named Remove, the path, then from history, takes no focus and is hidden from screen readers.",
    "An error the app reports marks the field aria-invalid and describes it with the message below it, which is an alert."
  ];
}
