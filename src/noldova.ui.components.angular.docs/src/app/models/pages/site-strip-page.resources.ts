/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { DocsKey } from "../docs-key.js";

export class SiteStripPageResources {
  public static readonly title: string = "Site strip";
  public static readonly componentName: string = "SiteStripComponent";
  public static readonly namesTitle: string = "Names with marks the site projects, and a note";
  public static readonly keys: readonly DocsKey[] = [];
  public static readonly roles: readonly string[] = [
    "It is a region named by its title, a level-2 heading with the id the site gives.",
    "Its names are a list, each nol-site-strip-item an item read as its name.",
    "A mark is decorative: a mask or a projected mark is hidden from assistive technology, and an image mark has empty alt text."
  ];
}
