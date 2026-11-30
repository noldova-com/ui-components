/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DocsKey } from "../docs-key.js";

export class SiteQuestionsPageResources {
  public static readonly title: string = "Site questions";
  public static readonly componentName: string = "SiteQuestionsComponent";
  public static readonly listTitle: string = "Questions that open one at a time, one of them with markup in its question";
  public static readonly keys: readonly DocsKey[] = [
    new DocsKey("Enter", "Opens the focused question, closing the one that was open in its list, or closes it."),
    new DocsKey("Space", "Opens or closes the focused question as Enter does.")
  ];
  public static readonly roles: readonly string[] = [
    "It is a region named by its title, a level-2 heading with the id the site gives.",
    "Each nol-site-question is a native disclosure, its question the summary that opens it, read with its expanded state; its chevron is hidden from assistive technology.",
    "The questions of one list share a name, so the browser keeps one open at a time."
  ];
}
