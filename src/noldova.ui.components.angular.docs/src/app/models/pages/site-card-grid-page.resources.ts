/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { DocsKey } from "../docs-key.js";

export class SiteCardGridPageResources {
  public static readonly title: string = "Site card grid";
  public static readonly componentName: string = "SiteCardGridComponent";
  public static readonly exampleTitle: string = "A grid of four cards in two columns";
  public static readonly keys: readonly DocsKey[] = [];
  public static readonly roles: readonly string[] = [
    "The grid adds no role of its own: assistive technology reads its cards, each an article, in the order the site gives them."
  ];
}
