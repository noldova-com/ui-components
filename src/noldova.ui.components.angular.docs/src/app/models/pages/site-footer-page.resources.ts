/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { DocsKey } from "../docs-key.js";

export class SiteFooterPageResources {
  public static readonly title: string = "Site footer";
  public static readonly componentName: string = "SiteFooterComponent";
  public static readonly exampleTitle: string = "A footer with its line and groups of links, one link drawn as its icon alone";
  public static readonly keys: readonly DocsKey[] = [];
  public static readonly roles: readonly string[] = [
    "It is the page's contentinfo landmark.",
    "Each group is a navigation landmark named by its title, and its drawn title is hidden from assistive technology; the current page's link is marked aria-current=\"page\".",
    "A link drawn as its icon alone is named by its label, which its tooltip shows; the owner's logo is a link named by the owner, its drawing hidden from assistive technology."
  ];
}
