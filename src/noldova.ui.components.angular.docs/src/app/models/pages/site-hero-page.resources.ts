/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { DocsKey } from "../docs-key.js";

export class SiteHeroPageResources {
  public static readonly title: string = "Site hero";
  public static readonly componentName: string = "SiteHeroComponent";
  public static readonly exampleTitle: string = "A hero with its line above, an accented headline, side text and two actions";
  public static readonly keys: readonly DocsKey[] = [];
  public static readonly roles: readonly string[] = [
    "It is a region named by its headline, the page's level-1 heading, with the id the site gives.",
    "Each action is a button link named by its label, its icon hidden from assistive technology.",
    "The shot, when the site gives one, is an image with the alt text the site gives."
  ];
}
