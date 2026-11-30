/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { DocsKey } from "../docs-key.js";

export class SiteCardPageResources {
  public static readonly title: string = "Site card";
  public static readonly componentName: string = "SiteCardComponent";
  public static readonly exampleTitle: string = "Cards with an icon, an index, a title and text, in a grid";
  public static readonly keys: readonly DocsKey[] = [];
  public static readonly roles: readonly string[] = [
    "Each card is an article holding its title, a level-3 heading.",
    "Its icon is hidden from assistive technology; its index is read as text."
  ];
}
