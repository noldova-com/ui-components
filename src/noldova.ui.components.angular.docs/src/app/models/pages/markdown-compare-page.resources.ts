/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DocsKey } from "../docs-key.js";

export class MarkdownComparePageResources {
  public static readonly title: string = "Markdown compare";
  public static readonly componentName: string = "MarkdownCompareComponent";
  public static readonly markdownCompareTitle: string = "Your text beside a new default, its changes marked";
  public static readonly keys: readonly DocsKey[] = [
    new DocsKey("Tab", "Moves the focus to each document's toolbar in turn.")
  ];
  public static readonly roles: readonly string[] = [
    "Each document is a region named by its title.",
    "The titles are text above each document."
  ];
}
