/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { DocsKey } from "../docs-key.js";

export class SiteSectionPageResources {
  public static readonly title: string = "Site section";
  public static readonly componentName: string = "SiteSectionComponent";
  public static readonly exampleTitle: string = "A section with its line above, its title, its copy and content of its own";
  public static readonly keys: readonly DocsKey[] = [];
  public static readonly roles: readonly string[] = [
    "It is a region named by its title, a level-2 heading with the id the site gives, and carries the section id the site gives, so a link can lead to it.",
    "The shot, when the site gives one, is an image with the alt text the site gives."
  ];
}
