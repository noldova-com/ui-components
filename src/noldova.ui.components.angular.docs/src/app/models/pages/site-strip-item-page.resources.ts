/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { DocsKey } from "../docs-key.js";

export class SiteStripItemPageResources {
  public static readonly title: string = "Site strip item";
  public static readonly componentName: string = "SiteStripItemComponent";
  public static readonly exampleTitle: string = "Names with a mask, an image mark and a projected icon";
  public static readonly keys: readonly DocsKey[] = [];
  public static readonly roles: readonly string[] = [
    "Each item is a list item read as its name.",
    "Its mark is decorative: a mask or a projected mark is hidden from assistive technology, and an image mark has empty alt text."
  ];
}
