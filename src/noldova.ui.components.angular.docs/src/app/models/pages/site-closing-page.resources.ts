/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { DocsKey } from "../docs-key.js";

export class SiteClosingPageResources {
  public static readonly title: string = "Site closing";
  public static readonly componentName: string = "SiteClosingComponent";
  public static readonly exampleTitle: string = "A closing with its mark, a button, a text link and a note";
  public static readonly keys: readonly DocsKey[] = [];
  public static readonly roles: readonly string[] = [
    "It is a region named by its title, a level-2 heading with the id the site gives.",
    "The button is a button link and the text link a link, each named by its label, their icons hidden from assistive technology.",
    "The mark is decorative, an image with empty alt text."
  ];
}
