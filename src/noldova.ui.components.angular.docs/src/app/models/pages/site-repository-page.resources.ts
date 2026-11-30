/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { DocsKey } from "../docs-key.js";

export class SiteRepositoryPageResources {
  public static readonly title: string = "Site repository";
  public static readonly componentName: string = "SiteRepositoryComponent";
  public static readonly cardTitle: string = "Copy and a link beside the repository's card, with a badge and facts";
  public static readonly keys: readonly DocsKey[] = [];
  public static readonly roles: readonly string[] = [
    "It is a region named by its title, a level-2 heading with the id the site gives; the card's heading is a level-3 one.",
    "The text link is a native link, its icon hidden from assistive technology.",
    "The facts are a list, each icon hidden from assistive technology; the mark is decorative, with empty alt text."
  ];
}
